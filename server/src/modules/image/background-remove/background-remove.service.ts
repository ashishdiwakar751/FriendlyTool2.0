/**
 * Image Background Remove Tool - Service
 * Business logic ONLY.
 * Reuses Image Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine.
 * Do NOT duplicate logic.
 */

import sharp from 'sharp';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ImageService } from '../image.service.js';
import { ImageValidatorUtil } from '../image-validator.util.js';
import { ImageUtil } from '../image.util.js';
import { ImageDimensions, ImageFormat } from '../image.types.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import {
  IBackgroundRemoveRepository,
  IBackgroundRemoveService,
} from './background-remove.interface.js';
import { backgroundRemoveRepository } from './background-remove.repository.js';
import {
  BackgroundRemoveInputFile,
  BackgroundRemoveOptions,
  BackgroundRemoveResult,
  BackgroundRemoveValidationResult,
  BackgroundRemovalMode,
  BackgroundRemovalProviderType,
  BackgroundType,
  IBackgroundRemovalAdapter,
} from './background-remove.types.js';

export class BackgroundRemoveService implements IBackgroundRemoveService {
  private static instance: BackgroundRemoveService;
  private readonly imageService: ImageService;
  private readonly repository: IBackgroundRemoveRepository;
  private readonly downloadService: DownloadService;
  private readonly adapters: Map<BackgroundRemovalProviderType, IBackgroundRemovalAdapter> =
    new Map();

  constructor(repository?: IBackgroundRemoveRepository) {
    this.repository = repository || backgroundRemoveRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): BackgroundRemoveService {
    if (!BackgroundRemoveService.instance) {
      BackgroundRemoveService.instance = new BackgroundRemoveService();
    }
    return BackgroundRemoveService.instance;
  }

  /**
   * Register an AI adapter for provider-independent architecture
   * (e.g. rembg, u2net, mediapipe, bria, clipdrop, remove.bg)
   */
  public registerAdapter(adapter: IBackgroundRemovalAdapter): void {
    if (adapter && adapter.name) {
      this.adapters.set(adapter.name, adapter);
    }
  }

  /**
   * Validates input image file against limits, formats, magic bytes, integrity, and background remove options
   */
  public async validateInputs(
    file: BackgroundRemoveInputFile,
    options?: BackgroundRemoveOptions
  ): Promise<BackgroundRemoveValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for background removal.');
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

    const detectedFormat = magicValidation.detectedFormat;
    if (!detectedFormat) {
      errors.push('Failed to detect valid image format from file headers (Invalid magic bytes).');
      return { isValid: false, errors };
    }

    // 4. Validate Format against Supported Formats list (PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF, GIF)
    const supportedList: ImageFormat[] = [
      'PNG',
      'JPG',
      'JPEG',
      'WEBP',
      'AVIF',
      'BMP',
      'TIFF',
      'GIF',
    ];
    if (!supportedList.includes(detectedFormat)) {
      errors.push(`Unsupported image format "${detectedFormat}" for background removal.`);
      return { isValid: false, errors };
    }

    // 5. Validate Dimensions (Maximum 20000 x 20000)
    const origDimensions = ImageUtil.detectDimensions(file.buffer, detectedFormat);
    const dimValidation = ImageValidatorUtil.validateImageDimensions(origDimensions, 20000, 20000);
    if (!dimValidation.isValid && dimValidation.error) {
      errors.push(dimValidation.error);
    }

    // 6. Validate Image Integrity (Check corrupted image)
    const integrityValidation = ImageValidatorUtil.validateImageIntegrity(
      file.buffer,
      detectedFormat
    );
    if (!integrityValidation.isValid && integrityValidation.error) {
      errors.push(`Corrupted image detected: ${integrityValidation.error}`);
    }

    // 7. Resolve Mode
    let resolvedMode: BackgroundRemovalMode = 'auto-ai';
    if (options?.mode) {
      const modeStr = options.mode.toString().toLowerCase();
      if (['auto-ai', 'automatic', 'auto'].includes(modeStr)) {
        resolvedMode = 'auto-ai';
      } else if (modeStr === 'foreground') {
        resolvedMode = 'foreground';
      } else if (modeStr === 'person') {
        resolvedMode = 'person';
      } else if (modeStr === 'object') {
        resolvedMode = 'object';
      } else {
        warnings.push(`Unknown mode "${options.mode}". Defaulting to "auto-ai".`);
      }
    }

    // 8. Resolve Background Type
    let resolvedBackgroundType: BackgroundType = 'transparent';
    if (options?.backgroundType) {
      const bgTypeStr = options.backgroundType.toString().toLowerCase();
      if (['transparent', 'alpha'].includes(bgTypeStr)) {
        resolvedBackgroundType = 'transparent';
      } else if (bgTypeStr === 'solid') {
        resolvedBackgroundType = 'solid';
      } else if (bgTypeStr === 'custom') {
        resolvedBackgroundType = 'custom';
      } else {
        warnings.push(
          `Unknown background type "${options.backgroundType}". Defaulting to "transparent".`
        );
      }
    }

    // 9. Resolve Color
    let resolvedBackgroundColor = '#FFFFFF';
    if (options?.backgroundColor) {
      resolvedBackgroundColor = options.backgroundColor;
    } else if (resolvedBackgroundType === 'custom') {
      resolvedBackgroundColor = '#FFFFFF';
    }

    // 10. Resolve Provider
    let resolvedProvider: BackgroundRemovalProviderType = 'default';
    if (options?.provider) {
      const provStr = options.provider.toString().toLowerCase() as BackgroundRemovalProviderType;
      if (
        ['default', 'rembg', 'u2net', 'mediapipe', 'bria', 'clipdrop', 'remove.bg'].includes(
          provStr
        )
      ) {
        resolvedProvider = provStr;
      }
    }

    // 11. Resolve Feather Radius
    let resolvedFeatherRadius = 0;
    if (options?.feathering !== undefined && options?.feathering !== null) {
      if (typeof options.feathering === 'number') {
        resolvedFeatherRadius = Math.max(0, Math.min(50, options.feathering));
      } else if (typeof options.feathering === 'boolean') {
        resolvedFeatherRadius = options.feathering ? 2 : 0;
      } else {
        const parsed = parseFloat(options.feathering.toString());
        if (!isNaN(parsed)) {
          resolvedFeatherRadius = Math.max(0, Math.min(50, parsed));
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedMode,
      resolvedBackgroundType,
      resolvedBackgroundColor,
      resolvedProvider,
      resolvedFeatherRadius,
    };
  }

  /**
   * Main Image Background Removal Routine
   */
  public async removeBackground(
    rawFile: Express.Multer.File | BackgroundRemoveInputFile,
    options?: BackgroundRemoveOptions
  ): Promise<BackgroundRemoveResult> {
    const startTime = Date.now();

    const normalizedFile: BackgroundRemoveInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input image file and options
    const validation = await this.validateInputs(normalizedFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const detectedFormat = validation.detectedFormat || 'PNG';
    const origDimensions = ImageUtil.detectDimensions(normalizedFile.buffer, detectedFormat);
    const mode = validation.resolvedMode || 'auto-ai';
    const backgroundType = validation.resolvedBackgroundType || 'transparent';
    const backgroundColor = validation.resolvedBackgroundColor || '#FFFFFF';
    const providerUsed = validation.resolvedProvider || 'default';
    const featherRadius = validation.resolvedFeatherRadius || 0;

    const preserveMetadata =
      options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    // Step 2: Perform Background Removal (via Provider Adapter or Built-in Sharp Engine)
    const originalSize = normalizedFile.buffer.length;
    const processedBuffer = await this.executeBackgroundRemoval({
      buffer: normalizedFile.buffer,
      format: detectedFormat,
      mode,
      backgroundType,
      backgroundColor,
      provider: providerUsed,
      featherRadius,
      edgeRefinement: options?.edgeRefinement,
      threshold: options?.threshold,
      preserveMetadata,
      stripExif,
      targetFormat: options?.targetFormat as ImageFormat,
    });

    const newSize = processedBuffer.length;

    // Step 3: Extract metadata of output image using Metadata Engine
    const metadata = await this.imageService.extractMetadata(
      processedBuffer,
      normalizedFile.originalname
    );
    const finalDimensions: ImageDimensions = {
      width: metadata.width || origDimensions.width,
      height: metadata.height || origDimensions.height,
    };

    // Step 4: Store processed image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(
      normalizedFile.originalname,
      'bg_removed'
    );
    const storageResult = await storageProvider.upload(
      processedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName =
      options?.customFilename || normalizedFile.originalname || 'bg_removed_image.png';
    const fileHash = ImageUtil.calculateImageHash(processedBuffer);

    // Step 5: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: metadata.mimeType,
      size: newSize,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 6: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'image-background-remove',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalDimensions: origDimensions,
        finalDimensions,
        mode,
        backgroundType,
        backgroundColor: backgroundType !== 'transparent' ? backgroundColor : undefined,
        providerUsed,
        format: metadata.format,
        originalSize,
        newSize,
      },
    });

    // Step 7: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'Background Remove',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
        country: options.country || null,
      });
    }

    // Step 8: Generate Download Information using Download Engine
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

    // Step 9: Return clean result (never expose internal paths or secrets)
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      mode,
      backgroundType,
      backgroundColor: backgroundType !== 'transparent' ? backgroundColor : undefined,
      providerUsed,
      originalDimensions: origDimensions,
      finalDimensions,
      originalSize,
      newSize,
      format: metadata.format,
      mimeType: metadata.mimeType,
      metadata,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Executes background removal logic via registered provider adapter or built-in engine
   */
  private async executeBackgroundRemoval(params: {
    buffer: Buffer;
    format: ImageFormat;
    mode: BackgroundRemovalMode;
    backgroundType: BackgroundType;
    backgroundColor: string;
    provider: BackgroundRemovalProviderType;
    featherRadius: number;
    edgeRefinement?: boolean | string | any;
    threshold?: number | string;
    preserveMetadata: boolean;
    stripExif: boolean;
    targetFormat?: ImageFormat;
  }): Promise<Buffer> {
    const {
      buffer,
      format,
      mode,
      backgroundType,
      backgroundColor,
      provider,
      featherRadius,
      edgeRefinement,
      threshold,
      preserveMetadata,
      stripExif,
      targetFormat,
    } = params;

    let resultBuffer: Buffer | undefined;

    // Check if an external provider adapter is registered and available
    if (provider !== 'default' && this.adapters.has(provider)) {
      const adapter = this.adapters.get(provider)!;
      try {
        if (await adapter.isAvailable()) {
          const res = await adapter.removeBackground(buffer, mode, {
            backgroundType,
            backgroundColor,
            feathering: featherRadius,
            edgeRefinement,
            threshold,
          });
          if (res.resultBuffer) {
            resultBuffer = res.resultBuffer;
          }
        }
      } catch {
        // Fallback to default engine if external provider adapter fails
        resultBuffer = undefined;
      }
    }

    // Built-in Default Image Processing Engine (using Sharp)
    if (!resultBuffer) {
      resultBuffer = await this.builtinBackgroundRemoval({
        buffer,
        backgroundType,
        backgroundColor,
        featherRadius,
        edgeRefinement,
        threshold,
      });
    }

    // Format & Metadata output processing
    let pipeline = sharp(resultBuffer);

    if (stripExif) {
      pipeline = pipeline.withMetadata({ exifInterface: {} });
    } else if (preserveMetadata) {
      pipeline = pipeline.withMetadata();
    }

    const outFormat = targetFormat || (backgroundType === 'transparent' ? 'PNG' : format);

    switch (outFormat) {
      case 'JPG':
      case 'JPEG':
        pipeline = pipeline.jpeg({ quality: 90, force: true });
        break;
      case 'WEBP':
        pipeline = pipeline.webp({ quality: 90, force: true });
        break;
      case 'AVIF':
        pipeline = pipeline.avif({ quality: 85, force: true });
        break;
      case 'BMP':
        pipeline = pipeline.toFormat('png'); // Fallback PNG container for BMP
        break;
      case 'TIFF':
        pipeline = pipeline.tiff({ quality: 90, force: true });
        break;
      case 'GIF':
        pipeline = pipeline.gif({ force: true });
        break;
      case 'PNG':
      default:
        pipeline = pipeline.png({ compressionLevel: 9, force: true });
        break;
    }

    return pipeline.toBuffer();
  }

  /**
   * Built-in foreground extraction & alpha mask generation engine using Sharp
   */
  private async builtinBackgroundRemoval(params: {
    buffer: Buffer;
    backgroundType: BackgroundType;
    backgroundColor: string;
    featherRadius: number;
    edgeRefinement?: boolean | string | any;
    threshold?: number | string;
  }): Promise<Buffer> {
    const { buffer, backgroundType, backgroundColor, featherRadius, threshold } = params;

    // Load original image to RGBA
    const { data: rawPixels, info } = await sharp(buffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const width = info.width;
    const height = info.height;

    // Detect background color by sampling outer border pixels (top-left, top-right, bottom-left, bottom-right corners)
    const corners = [
      0, // (0,0)
      (width - 1) * 4, // (w-1, 0)
      (height - 1) * width * 4, // (0, h-1)
      ((height - 1) * width + (width - 1)) * 4, // (w-1, h-1)
    ];

    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const idx of corners) {
      bgR += rawPixels[idx];
      bgG += rawPixels[idx + 1];
      bgB += rawPixels[idx + 2];
    }
    bgR = Math.round(bgR / corners.length);
    bgG = Math.round(bgG / corners.length);
    bgB = Math.round(bgB / corners.length);

    // Compute threshold limit for color difference
    const thresholdVal =
      threshold !== undefined && threshold !== null
        ? typeof threshold === 'number'
          ? threshold
          : parseFloat(threshold.toString()) || 45
        : 45;

    // Generate output RGBA buffer
    const outputBuffer = Buffer.alloc(rawPixels.length);

    for (let i = 0; i < rawPixels.length; i += 4) {
      const r = rawPixels[i];
      const g = rawPixels[i + 1];
      const b = rawPixels[i + 2];
      const a = rawPixels[i + 3];

      // Euclidean color distance in RGB space
      const dist = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);

      outputBuffer[i] = r;
      outputBuffer[i + 1] = g;
      outputBuffer[i + 2] = b;

      if (dist < thresholdVal) {
        // Background pixel -> set transparent alpha
        outputBuffer[i + 3] = 0;
      } else if (dist < thresholdVal + 20) {
        // Soft transition / edge refinement
        const alphaRatio = (dist - thresholdVal) / 20;
        outputBuffer[i + 3] = Math.round(a * alphaRatio);
      } else {
        // Foreground pixel -> keep original alpha
        outputBuffer[i + 3] = a;
      }
    }

    // Convert raw RGBA buffer back to PNG image
    let transparentImage = sharp(outputBuffer, {
      raw: { width, height, channels: 4 },
    });

    // Apply edge refinement / feathering if requested
    if (featherRadius > 0) {
      transparentImage = transparentImage.blur(featherRadius / 2 || 0.5);
    }

    const transparentPngBuffer = await transparentImage.png().toBuffer();

    // If backgroundType is solid or custom, composite over colored background
    if (backgroundType === 'solid' || backgroundType === 'custom') {
      const hexColor = backgroundColor || '#FFFFFF';
      return sharp({
        create: {
          width,
          height,
          channels: 4,
          background: hexColor,
        },
      })
        .composite([{ input: transparentPngBuffer, top: 0, left: 0 }])
        .png()
        .toBuffer();
    }

    return transparentPngBuffer;
  }
}

export const backgroundRemoveService = BackgroundRemoveService.getInstance();
