/**
 * Image Background Change Tool - Service
 * Business logic ONLY.
 * Reuses Image Foundation, Background Remove module, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine.
 * Do NOT duplicate logic.
 */

import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ImageService } from '../image.service.js';
import { ImageValidatorUtil } from '../image-validator.util.js';
import { ImageUtil } from '../image.util.js';
import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';
import { BackgroundRemoveService, backgroundRemoveService } from '../background-remove/background-remove.service.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { File } from '../../../models/file.model.js';
import { APP_CONFIG } from '../../../config/app.config.js';
import {
  IBackgroundChangeRepository,
  IBackgroundChangeService,
} from './background-change.interface.js';
import { backgroundChangeRepository } from './background-change.repository.js';
import {
  BackgroundChangeInputFile,
  BackgroundChangeOptions,
  BackgroundChangeResult,
  BackgroundChangeValidationResult,
  BackgroundChangeType,
  GradientDirection,
  PatternType,
  IBackgroundChangeAdapter,
} from './background-change.types.js';

export class BackgroundChangeService implements IBackgroundChangeService {
  private static instance: BackgroundChangeService;
  private readonly imageService: ImageService;
  private readonly bgRemoveService: BackgroundRemoveService;
  private readonly repository: IBackgroundChangeRepository;
  private readonly downloadService: DownloadService;
  private readonly adapters: Map<string, IBackgroundChangeAdapter> = new Map();

  constructor(repository?: IBackgroundChangeRepository) {
    this.repository = repository || backgroundChangeRepository;
    this.imageService = new ImageService();
    this.bgRemoveService = backgroundRemoveService;
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): BackgroundChangeService {
    if (!BackgroundChangeService.instance) {
      BackgroundChangeService.instance = new BackgroundChangeService();
    }
    return BackgroundChangeService.instance;
  }

  /**
   * Register a custom provider/adapter
   */
  public registerAdapter(adapter: IBackgroundChangeAdapter): void {
    if (adapter && adapter.name) {
      this.adapters.set(adapter.name, adapter);
    }
  }

  /**
   * Validates input image file against limits (100MB, 20000x20000), formats, magic bytes, integrity
   */
  public async validateInputs(
    file: BackgroundChangeInputFile,
    options?: BackgroundChangeOptions,
    bgFile?: BackgroundChangeInputFile
  ): Promise<BackgroundChangeValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No primary image file provided for background change.');
      return { isValid: false, errors };
    }

    // 1. Validate file size (100MB maximum)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    const sizeValidation = ImageValidatorUtil.validateImageSize(fileSize, MAX_SIZE_BYTES);
    if (!sizeValidation.isValid && sizeValidation.error) {
      errors.push(sizeValidation.error);
    }

    // 2. Validate MIME type
    if (file.mimetype) {
      const mimeValidation = ImageValidatorUtil.validateMimeType(file.mimetype);
      if (!mimeValidation.isValid && mimeValidation.error) {
        errors.push(mimeValidation.error);
      }
    }

    // 3. Validate Magic Bytes & Detect Format
    const magicValidation = ImageValidatorUtil.validateMagicBytes(file.buffer);
    if (!magicValidation.isValid && magicValidation.error) {
      errors.push(magicValidation.error);
      return { isValid: false, errors };
    }

    const detectedFormat = magicValidation.detectedFormat || ImageValidatorUtil.getFormatFromMimeType(file.mimetype) || 'PNG';

    // 4. Validate Dimensions (Maximum 20000 x 20000) & Integrity
    try {
      const metadata = await sharp(file.buffer).metadata();
      if (!metadata.width || !metadata.height) {
        errors.push('Failed to read image dimensions. Image file may be corrupted.');
      } else {
        const MAX_DIMENSION = 20000;
        const dimValidation = ImageValidatorUtil.validateImageDimensions(
          { width: metadata.width, height: metadata.height },
          MAX_DIMENSION,
          MAX_DIMENSION
        );
        if (!dimValidation.isValid && dimValidation.error) {
          errors.push(dimValidation.error);
        }
      }
    } catch (error: any) {
      errors.push(`Corrupted image file: ${error.message || 'Unable to decode image headers'}`);
      return { isValid: false, errors };
    }

    // 5. Validate Background Image File if custom / image background is requested
    const bgType = (options?.backgroundType as BackgroundChangeType) || 'solid';
    if ((bgType === 'image' || bgType === 'custom') && bgFile && bgFile.buffer) {
      const bgMagic = ImageValidatorUtil.validateMagicBytes(bgFile.buffer);
      if (!bgMagic.isValid && bgMagic.error) {
        errors.push(`Custom background image invalid: ${bgMagic.error}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedBackgroundType: bgType,
      resolvedBackgroundColor: options?.backgroundColor || '#ffffff',
    };
  }

  /**
   * Main service function: Changes image background using specified background mode
   */
  public async changeBackground(
    file: Express.Multer.File | BackgroundChangeInputFile,
    options?: BackgroundChangeOptions,
    bgFile?: Express.Multer.File | BackgroundChangeInputFile
  ): Promise<BackgroundChangeResult> {
    const startTime = Date.now();

    const inputFile: BackgroundChangeInputFile = {
      originalname: file.originalname,
      buffer: file.buffer,
      mimetype: file.mimetype,
      size: file.size || file.buffer.length,
    };

    const inputBgFile: BackgroundChangeInputFile | undefined = bgFile
      ? {
          originalname: bgFile.originalname,
          buffer: bgFile.buffer,
          mimetype: bgFile.mimetype,
          size: bgFile.size || bgFile.buffer.length,
        }
      : options?.backgroundImageFile;

    // Validate inputs
    const validation = await this.validateInputs(inputFile, options, inputBgFile);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    // Read original metadata & dimensions
    const origSharp = sharp(inputFile.buffer);
    const origMeta = await origSharp.metadata();
    const width = origMeta.width || 800;
    const height = origMeta.height || 600;
    const originalDimensions: ImageDimensions = { width, height };

    const foregroundMetadata: ImageMetadata = {
      width,
      height,
      format: (validation.detectedFormat || 'PNG') as ImageFormat,
      space: origMeta.space,
      channels: origMeta.channels,
      depth: origMeta.depth,
      hasAlpha: origMeta.hasAlpha,
      isAnimated: origMeta.pages ? origMeta.pages > 1 : false,
    };

    // Step 1: Automatic Foreground Extraction using Background Remove module
    const bgRemoveResult = await this.bgRemoveService.removeBackground(inputFile, {
      preserveMetadata: true,
      edgeRefinement: options?.edgeRefinement,
      feathering: options?.feathering,
      threshold: options?.threshold,
    });

    // Retrieve transparent foreground buffer from storage engine using output file record
    const storageProvider = StorageFactory.getInstance().getProvider();
    const fgFileDoc = await File.findById(bgRemoveResult.fileId);
    let transparentFgBuffer: Buffer;

    if (fgFileDoc && fgFileDoc.storedName) {
      const stream = await storageProvider.getStream(fgFileDoc.storedName);
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
      }
      transparentFgBuffer = Buffer.concat(chunks);
    } else {
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to extract transparent foreground image layer');
    }

    const resolvedBgType = (options?.backgroundType as BackgroundChangeType) || 'solid';
    let finalImageBuffer: Buffer;

    // Step 2: Synthesize or prepare background layer based on type
    if (resolvedBgType === 'transparent') {
      finalImageBuffer = transparentFgBuffer;
    } else {
      const backgroundCanvas = await this.createBackgroundCanvas(
        resolvedBgType,
        width,
        height,
        inputFile.buffer,
        inputBgFile,
        options
      );

      // Optional Shadow Blending under foreground
      const compositeLayers: sharp.OverlayOptions[] = [];

      if (options?.shadowBlending) {
        const shadowLayer = await this.createShadowLayer(width, height, options.shadowBlending);
        if (shadowLayer) {
          compositeLayers.push({ input: shadowLayer, top: 0, left: 0 });
        }
      }

      // Add foreground layer on top
      compositeLayers.push({ input: transparentFgBuffer, top: 0, left: 0 });

      // Composite foreground over background canvas
      let compositeSharp = sharp(backgroundCanvas).composite(compositeLayers);

      // Target format resolution
      const targetFormat = (options?.targetFormat || validation.detectedFormat || 'PNG') as ImageFormat;
      const preserveMeta = options?.preserveMetadata === true || options?.preserveMetadata === 'true';
      const stripExif = options?.stripExif === true || options?.stripExif === 'true';

      if (preserveMeta && !stripExif && origMeta.exif) {
        compositeSharp = compositeSharp.withMetadata();
      }

      finalImageBuffer = await compositeSharp.toFormat(targetFormat.toLowerCase() as any).toBuffer();
    }

    // Read final output metadata
    const finalMeta = await sharp(finalImageBuffer).metadata();
    const finalDimensions: ImageDimensions = {
      width: finalMeta.width || width,
      height: finalMeta.height || height,
    };
    const outputFormat = (options?.targetFormat || validation.detectedFormat || 'PNG') as ImageFormat;
    const outputMime = ImageUtil.getMimeType(outputFormat);

    const outputMetadata: ImageMetadata = {
      width: finalDimensions.width,
      height: finalDimensions.height,
      format: outputFormat,
      space: finalMeta.space,
      channels: finalMeta.channels,
      depth: finalMeta.depth,
      hasAlpha: finalMeta.hasAlpha,
      isAnimated: finalMeta.pages ? finalMeta.pages > 1 : false,
    };

    // Step 3: Store changed background image using Storage Engine
    const storedName = ImageUtil.generateSafeFilename(inputFile.originalname, 'bg_changed');
    const storageResult = await storageProvider.upload(
      finalImageBuffer,
      storedName,
      outputMime
    );

    const originalName = options?.customFilename || inputFile.originalname || 'bg_changed_image.png';
    const fileHash = ImageUtil.calculateImageHash(finalImageBuffer);

    // Step 4: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: outputMime,
      size: finalImageBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 5: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'image-background-change',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalDimensions,
        finalDimensions,
        backgroundType: resolvedBgType,
        backgroundColor: options?.backgroundColor,
        format: outputFormat,
        originalSize: inputFile.size || inputFile.buffer.length,
        newSize: finalImageBuffer.length,
      },
    });

    // Step 6: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'Background Change',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
        country: options.country || null,
      });
    }

    // Step 7: Generate Download Information using Download Engine
    let downloadToken = '';
    let downloadUrl = '';

    try {
      downloadToken = await this.downloadService.generateDownloadToken({
        fileId: (fileDoc._id as unknown as string).toString(),
        userId: options?.userId,
      });
      downloadUrl = `/api/v1/execution/download?token=${downloadToken}`;
    } catch {
      downloadUrl = `/api/v1/files/download/${fileDoc._id}`;
    }

    // Step 8: Return clean result
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      backgroundType: resolvedBgType,
      backgroundColor: options?.backgroundColor,
      originalDimensions,
      finalDimensions,
      originalSize: inputFile.size || inputFile.buffer.length,
      newSize: finalImageBuffer.length,
      format: outputFormat,
      mimeType: outputMime,
      foregroundMetadata,
      outputMetadata,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Helper: Creates background layer buffer matching target width & height
   */
  private async createBackgroundCanvas(
    type: BackgroundChangeType,
    width: number,
    height: number,
    originalBuffer: Buffer,
    bgFile?: BackgroundChangeInputFile,
    options?: BackgroundChangeOptions
  ): Promise<Buffer> {
    switch (type) {
      case 'solid': {
        const color = options?.backgroundColor || '#ffffff';
        return sharp({
          create: {
            width,
            height,
            channels: 4,
            background: color,
          },
        })
          .png()
          .toBuffer();
      }

      case 'gradient': {
        let colors = ['#3a7bd5', '#3a6073'];
        if (options?.gradientColors) {
          if (Array.isArray(options.gradientColors) && options.gradientColors.length >= 2) {
            colors = options.gradientColors;
          } else if (typeof options.gradientColors === 'string') {
            const split = options.gradientColors.split(',').map((c) => c.trim());
            if (split.length >= 2) colors = split;
          }
        }
        const dir = (options?.gradientDirection as GradientDirection) || 'to-br';
        const svg = this.generateGradientSvg(width, height, colors, dir);
        return sharp(Buffer.from(svg)).png().toBuffer();
      }

      case 'blur': {
        const rawSigma = options?.blurSigma ? Number(options.blurSigma) : 30;
        const sigma = Math.min(Math.max(rawSigma || 30, 1), 100);
        return sharp(originalBuffer)
          .resize(width, height, { fit: 'cover' })
          .blur(sigma)
          .png()
          .toBuffer();
      }

      case 'pattern': {
        const pType = (options?.patternType as PatternType) || 'dots';
        const pColor = options?.patternColor || '#cbd5e1';
        const pBg = options?.patternBgColor || '#f8fafc';
        const pScale = options?.patternScale ? Number(options.patternScale) : 20;
        const svg = this.generatePatternSvg(width, height, pType, pColor, pBg, pScale);
        return sharp(Buffer.from(svg)).png().toBuffer();
      }

      case 'image':
      case 'custom': {
        if (bgFile && bgFile.buffer) {
          return sharp(bgFile.buffer)
            .resize(width, height, { fit: 'cover' })
            .png()
            .toBuffer();
        }
        // Fallback to solid color if background image file is missing
        const fallbackColor = options?.backgroundColor || '#f1f5f9';
        return sharp({
          create: {
            width,
            height,
            channels: 4,
            background: fallbackColor,
          },
        })
          .png()
          .toBuffer();
      }

      default: {
        return sharp({
          create: {
            width,
            height,
            channels: 4,
            background: '#ffffff',
          },
        })
          .png()
          .toBuffer();
      }
    }
  }

  /**
   * Helper: Generates SVG linear or radial gradient
   */
  private generateGradientSvg(
    width: number,
    height: number,
    colors: string[],
    direction: GradientDirection
  ): string {
    let x1 = '0%', y1 = '0%', x2 = '100%', y2 = '100%';
    let isRadial = false;

    switch (direction) {
      case 'to-r': x1 = '0%'; y1 = '0%'; x2 = '100%'; y2 = '0%'; break;
      case 'to-l': x1 = '100%'; y1 = '0%'; x2 = '0%'; y2 = '0%'; break;
      case 'to-b': x1 = '0%'; y1 = '0%'; x2 = '0%'; y2 = '100%'; break;
      case 'to-t': x1 = '0%'; y1 = '100%'; x2 = '0%'; y2 = '0%'; break;
      case 'to-br': x1 = '0%'; y1 = '0%'; x2 = '100%'; y2 = '100%'; break;
      case 'to-bl': x1 = '100%'; y1 = '0%'; x2 = '0%'; y2 = '100%'; break;
      case 'to-tr': x1 = '0%'; y1 = '100%'; x2 = '100%'; y2 = '0%'; break;
      case 'to-tl': x1 = '100%'; y1 = '100%'; x2 = '0%'; y2 = '0%'; break;
      case 'radial': isRadial = true; break;
    }

    const stopStep = 100 / (colors.length - 1 || 1);
    const stops = colors
      .map((c, i) => `<stop offset="${Math.round(i * stopStep)}%" stop-color="${c}" />`)
      .join('\n');

    if (isRadial) {
      return `
        <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad" cx="50%" cy="50%" r="75%">
              ${stops}
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad)" />
        </svg>
      `;
    }

    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
            ${stops}
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grad)" />
      </svg>
    `;
  }

  /**
   * Helper: Generates SVG pattern canvas
   */
  private generatePatternSvg(
    width: number,
    height: number,
    type: PatternType,
    color: string,
    bgColor: string,
    scale: number
  ): string {
    const size = Math.max(scale, 10);
    let patternContent = '';

    switch (type) {
      case 'dots':
      case 'polka':
        patternContent = `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 4}" fill="${color}" />`;
        break;
      case 'grid':
        patternContent = `<path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="${color}" stroke-width="1"/>`;
        break;
      case 'checkerboard':
        patternContent = `
          <rect width="${size / 2}" height="${size / 2}" fill="${color}" />
          <rect x="${size / 2}" y="${size / 2}" width="${size / 2}" height="${size / 2}" fill="${color}" />
        `;
        break;
      case 'stripes':
        patternContent = `<line x1="0" y1="0" x2="0" y2="${size}" stroke="${color}" stroke-width="${size / 2}" />`;
        break;
      case 'diagonal-lines':
      default:
        patternContent = `<path d="M-1,1 l2,-2 M0,${size} l${size},-${size} M${size - 1},${size + 1} l2,-2" stroke="${color}" stroke-width="1.5"/>`;
        break;
    }

    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pat" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
            ${patternContent}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="${bgColor}" />
        <rect width="100%" height="100%" fill="url(#pat)" />
      </svg>
    `;
  }

  /**
   * Helper: Generates soft drop shadow layer SVG
   */
  private async createShadowLayer(
    width: number,
    height: number,
    shadowOpt: any
  ): Promise<Buffer | null> {
    const enabled = typeof shadowOpt === 'boolean' ? shadowOpt : shadowOpt?.enabled !== false;
    if (!enabled) return null;

    const opacity = shadowOpt?.opacity ?? 0.4;
    const blur = shadowOpt?.blur ?? 15;
    const offsetX = shadowOpt?.offsetX ?? 10;
    const offsetY = shadowOpt?.offsetY ?? 15;
    const shadowColor = shadowOpt?.color || '#000000';

    const svg = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <filter id="shadow">
          <feDropShadow dx="${offsetX}" dy="${offsetY}" stdDeviation="${blur}" flood-color="${shadowColor}" flood-opacity="${opacity}" />
        </filter>
        <rect x="5%" y="5%" width="90%" height="90%" fill="transparent" filter="url(#shadow)" />
      </svg>
    `;

    return sharp(Buffer.from(svg)).png().toBuffer();
  }
}

export const backgroundChangeService = BackgroundChangeService.getInstance();
