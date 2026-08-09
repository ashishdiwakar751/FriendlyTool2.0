/**
 * Image Resize Tool - Service
 * Business logic ONLY.
 * Reuses Image Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine.
 * Do NOT duplicate logic.
 */

import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ImageService } from '../image.service.js';
import { ImageValidatorUtil } from '../image-validator.util.js';
import { ImageUtil } from '../image.util.js';
import { ImageDimensions, ImageFormat } from '../image.types.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IResizeImageRepository, IResizeImageService } from './resize.interface.js';
import { resizeImageRepository } from './resize.repository.js';
import {
  InterpolationKernel,
  ResizeImageInputFile,
  ResizeImageOptions,
  ResizeImageResult,
  ResizeMode,
  ResizeValidationResult,
} from './resize.types.js';

export class ResizeImageService implements IResizeImageService {
  private static instance: ResizeImageService;
  private readonly imageService: ImageService;
  private readonly repository: IResizeImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IResizeImageRepository) {
    this.repository = repository || resizeImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): ResizeImageService {
    if (!ResizeImageService.instance) {
      ResizeImageService.instance = new ResizeImageService();
    }
    return ResizeImageService.instance;
  }

  /**
   * Validates input image file against limits, formats, magic bytes, and dimensions
   */
  public async validateInputs(
    file: ResizeImageInputFile,
    options?: ResizeImageOptions
  ): Promise<ResizeValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for resizing.');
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
      errors.push('Failed to detect valid image format from file headers.');
      return { isValid: false, errors };
    }

    // 4. Validate Format against Supported Formats list
    const supportedList: ImageFormat[] = ['PNG', 'JPG', 'JPEG', 'WEBP', 'AVIF', 'BMP', 'TIFF', 'GIF', 'SVG'];
    if (!supportedList.includes(detectedFormat)) {
      errors.push(`Unsupported image format "${detectedFormat}" for resizing.`);
      return { isValid: false, errors };
    }

    // 5. Validate Dimensions (Maximum 20000 x 20000)
    const origDimensions = ImageUtil.detectDimensions(file.buffer, detectedFormat);
    const dimValidation = ImageValidatorUtil.validateImageDimensions(origDimensions, 20000, 20000);
    if (!dimValidation.isValid && dimValidation.error) {
      errors.push(dimValidation.error);
    }

    // 6. Validate Image Integrity
    const integrityValidation = ImageValidatorUtil.validateImageIntegrity(file.buffer, detectedFormat);
    if (!integrityValidation.isValid && integrityValidation.error) {
      errors.push(integrityValidation.error);
    }

    // 7. Validate and Resolve Resize Mode & Dimensions
    const resolvedMode = this.resolveMode(options);
    const targetDimensions = this.calculateTargetDimensions(origDimensions, options, resolvedMode);

    if (targetDimensions.width <= 0 || targetDimensions.height <= 0) {
      errors.push('Target resize dimensions must be greater than 0.');
    }

    if (targetDimensions.width > 20000 || targetDimensions.height > 20000) {
      errors.push('Target resize dimensions exceed maximum allowable limit of 20000 x 20000.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedMode,
      targetDimensions,
    };
  }

  /**
   * Main Image Resize Routine
   */
  public async resizeImage(
    rawFile: Express.Multer.File | ResizeImageInputFile,
    options?: ResizeImageOptions
  ): Promise<ResizeImageResult> {
    const startTime = Date.now();

    const normalizedFile: ResizeImageInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input image file and parameters
    const validation = await this.validateInputs(normalizedFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const detectedFormat = validation.detectedFormat || 'PNG';
    const mode = validation.resolvedMode || 'width-height';
    const targetDimensions = validation.targetDimensions || { width: 800, height: 600 };
    const origDimensions = ImageUtil.detectDimensions(normalizedFile.buffer, detectedFormat);

    const preserveMetadata =
      options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    const interpolation: InterpolationKernel = (options?.interpolation as InterpolationKernel) || 'lanczos3';

    // Step 2: Perform Image Resizing
    const originalSize = normalizedFile.buffer.length;
    const resizedBuffer = await this.performImageResizing({
      buffer: normalizedFile.buffer,
      format: detectedFormat,
      targetDimensions,
      mode,
      fitOption: options?.fit,
      position: options?.position,
      background: options?.background,
      interpolation,
      preserveMetadata,
      stripExif,
      targetFormat: options?.targetFormat as ImageFormat,
    });

    const newSize = resizedBuffer.length;

    // Step 3: Extract metadata of resized output image using Metadata Engine
    const metadata = await this.imageService.extractMetadata(resizedBuffer, normalizedFile.originalname);
    const newDimensions: ImageDimensions = {
      width: metadata.width || targetDimensions.width,
      height: metadata.height || targetDimensions.height,
    };

    // Step 4: Calculate Aspect Ratio
    const gcd = this.getGCD(newDimensions.width, newDimensions.height);
    const aspectNumeric =
      newDimensions.height > 0 ? Math.round((newDimensions.width / newDimensions.height) * 100) / 100 : 1;
    const aspectFormatted = gcd > 0 ? `${newDimensions.width / gcd}:${newDimensions.height / gcd}` : `${aspectNumeric}:1`;

    // Step 5: Store resized image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(normalizedFile.originalname, 'resized');
    const storageResult = await storageProvider.upload(
      resizedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName = options?.customFilename || normalizedFile.originalname || 'resized_image';
    const fileHash = ImageUtil.calculateImageHash(resizedBuffer);

    // Step 6: Create Output File document in DB via Repository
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

    // Step 7: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'image-resize',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalDimensions: origDimensions,
        newDimensions,
        aspectRatio: aspectFormatted,
        mode,
        interpolation,
        format: metadata.format,
        originalSize,
        newSize,
      },
    });

    // Step 8: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'Image Resize',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
        country: options.country || null,
      });
    }

    // Step 9: Generate Download Information using Download Engine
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

    // Step 10: Return clean result (never expose internal paths or secrets)
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      originalDimensions: origDimensions,
      newDimensions,
      aspectRatio: {
        numeric: aspectNumeric,
        formatted: aspectFormatted,
      },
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
   * Resolves mode string from options
   */
  private resolveMode(options?: ResizeImageOptions): ResizeMode {
    const rawMode = (options?.mode || '').toString().toLowerCase();

    if (rawMode === 'width-only' || rawMode === 'width_only' || rawMode === 'width') return 'width-only';
    if (rawMode === 'height-only' || rawMode === 'height_only' || rawMode === 'height') return 'height-only';
    if (rawMode === 'percentage' || rawMode === 'scale' || rawMode === 'percentage-scale') return 'percentage';
    if (rawMode === 'fit') return 'fit';
    if (rawMode === 'fill') return 'fill';
    if (rawMode === 'stretch') return 'stretch';
    if (rawMode === 'contain') return 'contain';
    if (rawMode === 'cover') return 'cover';
    if (rawMode === 'original-aspect-ratio' || rawMode === 'aspect-ratio' || rawMode === 'aspectratio') return 'original-aspect-ratio';

    if (options?.width && !options?.height) return 'width-only';
    if (options?.height && !options?.width) return 'height-only';
    if (options?.percentage) return 'percentage';

    return 'width-height';
  }

  /**
   * Calculates target dimensions based on original dimensions, user inputs, and mode
   */
  private calculateTargetDimensions(
    orig: ImageDimensions,
    options: ResizeImageOptions | undefined,
    mode: ResizeMode
  ): ImageDimensions {
    const origWidth = orig.width > 0 ? orig.width : 800;
    const origHeight = orig.height > 0 ? orig.height : 600;
    const aspect = origWidth / origHeight;

    const inputWidth = options?.width !== undefined ? parseInt(options.width.toString(), 10) : undefined;
    const inputHeight = options?.height !== undefined ? parseInt(options.height.toString(), 10) : undefined;
    const inputPercentage = options?.percentage !== undefined ? parseFloat(options.percentage.toString()) : undefined;

    switch (mode) {
      case 'percentage': {
        const pct = inputPercentage && !isNaN(inputPercentage) && inputPercentage > 0 ? inputPercentage / 100 : 1;
        return {
          width: Math.max(1, Math.round(origWidth * pct)),
          height: Math.max(1, Math.round(origHeight * pct)),
        };
      }

      case 'width-only': {
        const targetW = inputWidth && !isNaN(inputWidth) && inputWidth > 0 ? inputWidth : origWidth;
        return {
          width: targetW,
          height: Math.max(1, Math.round(targetW / aspect)),
        };
      }

      case 'height-only': {
        const targetH = inputHeight && !isNaN(inputHeight) && inputHeight > 0 ? inputHeight : origHeight;
        return {
          width: Math.max(1, Math.round(targetH * aspect)),
          height: targetH,
        };
      }

      case 'original-aspect-ratio': {
        if (inputWidth && !inputHeight) {
          return { width: inputWidth, height: Math.max(1, Math.round(inputWidth / aspect)) };
        }
        if (inputHeight && !inputWidth) {
          return { width: Math.max(1, Math.round(inputHeight * aspect)), height: inputHeight };
        }
        if (inputWidth && inputHeight) {
          const scaleW = inputWidth / origWidth;
          const scaleH = inputHeight / origHeight;
          const scale = Math.min(scaleW, scaleH);
          return {
            width: Math.max(1, Math.round(origWidth * scale)),
            height: Math.max(1, Math.round(origHeight * scale)),
          };
        }
        return { width: origWidth, height: origHeight };
      }

      case 'fit':
      case 'contain':
      case 'cover':
      case 'fill':
      case 'stretch':
      case 'width-height':
      default: {
        const reqW = inputWidth && !isNaN(inputWidth) && inputWidth > 0 ? inputWidth : origWidth;
        const reqH = inputHeight && !isNaN(inputHeight) && inputHeight > 0 ? inputHeight : origHeight;

        const preserveAspect =
          options?.preserveAspectRatio === true ||
          options?.preserveAspectRatio === 'true' ||
          options?.maintainAspectRatio === true ||
          options?.maintainAspectRatio === 'true';

        if (preserveAspect && mode === 'width-height') {
          const scaleW = reqW / origWidth;
          const scaleH = reqH / origHeight;
          const scale = Math.min(scaleW, scaleH);
          return {
            width: Math.max(1, Math.round(origWidth * scale)),
            height: Math.max(1, Math.round(origHeight * scale)),
          };
        }

        return { width: reqW, height: reqH };
      }
    }
  }

  /**
   * Helper function to calculate Greatest Common Divisor
   */
  private getGCD(a: number, b: number): number {
    return b === 0 ? a : this.getGCD(b, a % b);
  }

  /**
   * Internal routine for executing image resizing using Sharp (or fallback buffer processing)
   */
  private async performImageResizing(params: {
    buffer: Buffer;
    format: ImageFormat;
    targetDimensions: ImageDimensions;
    mode: ResizeMode;
    fitOption?: string;
    position?: string;
    background?: string;
    interpolation: InterpolationKernel;
    preserveMetadata: boolean;
    stripExif: boolean;
    targetFormat?: ImageFormat;
  }): Promise<Buffer> {
    const {
      buffer,
      format,
      targetDimensions,
      mode,
      fitOption,
      position,
      background,
      interpolation,
      preserveMetadata,
      stripExif,
      targetFormat,
    } = params;

    let sharp: any = null;
    try {
      const sharpModule = await import('sharp');
      sharp = sharpModule.default || sharpModule;
    } catch {
      sharp = null;
    }

    if (sharp) {
      try {
        const isAnimated = format === 'GIF' || format === 'WEBP';
        let pipeline = sharp(buffer, { animated: isAnimated });

        if (preserveMetadata && !stripExif) {
          pipeline = pipeline.withMetadata();
        }

        // Map mode to Sharp fit parameter
        let sharpFit: 'cover' | 'contain' | 'fill' | 'inside' | 'outside' = 'contain';
        if (fitOption && ['cover', 'contain', 'fill', 'inside', 'outside'].includes(fitOption.toLowerCase())) {
          sharpFit = fitOption.toLowerCase() as any;
        } else {
          switch (mode) {
            case 'stretch':
            case 'fill':
              sharpFit = 'fill';
              break;
            case 'cover':
              sharpFit = 'cover';
              break;
            case 'contain':
              sharpFit = 'contain';
              break;
            case 'fit':
            case 'original-aspect-ratio':
              sharpFit = 'inside';
              break;
            default:
              sharpFit = 'inside';
              break;
          }
        }

        const resizeOpts: any = {
          width: targetDimensions.width,
          height: targetDimensions.height,
          fit: sharpFit,
          kernel: interpolation || 'lanczos3',
          position: position || 'center',
        };

        if (background) {
          resizeOpts.background = background;
        }

        pipeline = pipeline.resize(resizeOpts);

        // Format conversion if requested or default format options
        const outputFormat = (targetFormat || format).toUpperCase();
        switch (outputFormat) {
          case 'JPG':
          case 'JPEG':
            pipeline = pipeline.jpeg({ quality: 90, progressive: true });
            break;
          case 'PNG':
            pipeline = pipeline.png({ compressionLevel: 6 });
            break;
          case 'WEBP':
            pipeline = pipeline.webp({ quality: 90 });
            break;
          case 'AVIF':
            pipeline = pipeline.avif({ quality: 80 });
            break;
          case 'TIFF':
            pipeline = pipeline.tiff({ compression: 'deflate' });
            break;
          case 'GIF':
            pipeline = pipeline.gif({ recompress: true });
            break;
          default:
            break;
        }

        const resizedBuffer = await pipeline.toBuffer();
        if (resizedBuffer && resizedBuffer.length > 0) {
          return resizedBuffer;
        }
      } catch {
        // Fallback if sharp transformation fails on edge case
      }
    }

    // Fallback logic if Sharp is unavailable or fails: return original buffer
    return buffer;
  }
}

export const resizeImageService = ResizeImageService.getInstance();
