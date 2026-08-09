/**
 * Image Compression Tool - Service
 * Business logic ONLY.
 * Reuses Image Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine.
 * Do NOT duplicate logic.
 */

import crypto from 'node:crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ImageService } from '../image.service.js';
import { ImageValidatorUtil } from '../image-validator.util.js';
import { ImageUtil } from '../image.util.js';
import { ImageFormat } from '../image.types.js';
import { SUPPORTED_IMAGE_FORMATS } from '../image.constants.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { ICompressImageRepository, ICompressImageService } from './compress.interface.js';
import { compressImageRepository } from './compress.repository.js';
import {
  CompressionMode,
  CompressImageInputFile,
  CompressImageOptions,
  CompressImageResult,
  CompressValidationResult,
} from './compress.types.js';

export class CompressImageService implements ICompressImageService {
  private static instance: CompressImageService;
  private readonly imageService: ImageService;
  private readonly repository: ICompressImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ICompressImageRepository) {
    this.repository = repository || compressImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): CompressImageService {
    if (!CompressImageService.instance) {
      CompressImageService.instance = new CompressImageService();
    }
    return CompressImageService.instance;
  }

  /**
   * Validates input image file against limits, formats, magic bytes, and dimensions
   */
  public async validateInputs(
    file: CompressImageInputFile,
    options?: CompressImageOptions
  ): Promise<CompressValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for compression.');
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

    // 4. Validate Format against Supported Formats list (PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF, GIF)
    const supportedList: ImageFormat[] = ['PNG', 'JPG', 'JPEG', 'WEBP', 'AVIF', 'BMP', 'TIFF', 'GIF'];
    if (!supportedList.includes(detectedFormat)) {
      errors.push(`Unsupported image format "${detectedFormat}" for compression.`);
      return { isValid: false, errors };
    }

    // 5. Validate Dimensions (Maximum 20000 x 20000)
    const dimensions = ImageUtil.detectDimensions(file.buffer, detectedFormat);
    const dimValidation = ImageValidatorUtil.validateImageDimensions(dimensions, 20000, 20000);
    if (!dimValidation.isValid && dimValidation.error) {
      errors.push(dimValidation.error);
    }

    // 6. Validate Image Integrity
    const integrityValidation = ImageValidatorUtil.validateImageIntegrity(file.buffer, detectedFormat);
    if (!integrityValidation.isValid && integrityValidation.error) {
      errors.push(integrityValidation.error);
    }

    // 7. Resolve Compression Mode and Quality
    const modeStr = (options?.mode || 'balanced').toString().toLowerCase() as CompressionMode;
    const validModes: CompressionMode[] = ['lossless', 'lossy', 'balanced', 'maximum', 'custom'];
    const resolvedMode: CompressionMode = validModes.includes(modeStr) ? modeStr : 'balanced';

    let resolvedQuality = this.resolveQuality(resolvedMode, options?.quality);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedMode,
      resolvedQuality,
    };
  }

  /**
   * Main Image Compression Routine
   */
  public async compressImage(
    rawFile: Express.Multer.File | CompressImageInputFile,
    options?: CompressImageOptions
  ): Promise<CompressImageResult> {
    const startTime = Date.now();

    const normalizedFile: CompressImageInputFile = {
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
    const mode = validation.resolvedMode || 'balanced';
    const quality = validation.resolvedQuality || 80;

    const preserveMetadata =
      options?.preserveMetadata === true ||
      options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    // Step 2: Perform Image Compression
    const originalSize = normalizedFile.buffer.length;
    const compressedBuffer = await this.performImageCompression({
      buffer: normalizedFile.buffer,
      format: detectedFormat,
      mode,
      quality,
      preserveMetadata,
      stripExif,
    });
    const compressedSize = compressedBuffer.length;

    // Step 3: Compression ratio calculation & size comparison
    const savedBytes = originalSize - compressedSize;
    const ratioNumeric = originalSize > 0 ? (savedBytes / originalSize) * 100 : 0;
    const compressionPercentage = Math.round(ratioNumeric * 100) / 100;
    const compressionRatio = `${compressionPercentage >= 0 ? '-' : '+'}${Math.abs(compressionPercentage).toFixed(2)}%`;

    // Step 4: Extract metadata of output image using Metadata Engine
    const metadata = await this.imageService.extractMetadata(compressedBuffer, normalizedFile.originalname);

    // Step 5: Store compressed image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(normalizedFile.originalname, 'compressed');
    const storageResult = await storageProvider.upload(
      compressedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName = options?.customFilename || normalizedFile.originalname || 'compressed_image';
    const fileHash = ImageUtil.calculateImageHash(compressedBuffer);

    // Step 6: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: metadata.mimeType,
      size: compressedSize,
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
      jobType: 'image-compress',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalSize,
        compressedSize,
        compressionPercentage,
        compressionRatio,
        mode,
        quality,
        format: metadata.format,
        width: metadata.width,
        height: metadata.height,
      },
    });

    // Step 8: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'Image Compress',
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
      originalSize,
      compressedSize,
      compressionPercentage,
      compressionRatio,
      format: metadata.format,
      mimeType: metadata.mimeType,
      width: metadata.width,
      height: metadata.height,
      metadata,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Resolves target quality integer (1-100) based on mode and optional quality input
   */
  private resolveQuality(mode: CompressionMode, customQuality?: number | string): number {
    if (mode === 'lossless') {
      return 100;
    }

    let parsedQuality = 80;
    if (customQuality !== undefined && customQuality !== null) {
      const num = typeof customQuality === 'number' ? customQuality : parseInt(customQuality, 10);
      if (!isNaN(num)) {
        parsedQuality = Math.max(1, Math.min(100, num));
        return parsedQuality;
      }
    }

    switch (mode) {
      case 'lossy':
        return 70;
      case 'balanced':
        return 80;
      case 'maximum':
        return 45;
      case 'custom':
        return parsedQuality;
      default:
        return 80;
    }
  }

  /**
   * Internal routine for executing image compression using Sharp (or fallback buffer processing)
   */
  private async performImageCompression(params: {
    buffer: Buffer;
    format: ImageFormat;
    mode: CompressionMode;
    quality: number;
    preserveMetadata: boolean;
    stripExif: boolean;
  }): Promise<Buffer> {
    const { buffer, format, mode, quality, preserveMetadata, stripExif } = params;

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

        const normalizedFormat = format.toUpperCase();

        switch (normalizedFormat) {
          case 'JPG':
          case 'JPEG':
            pipeline = pipeline.jpeg({
              quality: mode === 'lossless' ? 100 : quality,
              progressive: true,
              mozjpeg: true,
            });
            break;

          case 'PNG':
            pipeline = pipeline.png({
              quality: mode === 'lossless' ? 100 : quality,
              compressionLevel: mode === 'maximum' ? 9 : 6,
              palette: mode === 'maximum' || mode === 'lossy',
            });
            break;

          case 'WEBP':
            pipeline = pipeline.webp({
              quality: mode === 'lossless' ? 100 : quality,
              lossless: mode === 'lossless',
              effort: mode === 'maximum' ? 6 : 4,
            });
            break;

          case 'AVIF':
            pipeline = pipeline.avif({
              quality: mode === 'lossless' ? 100 : quality,
              lossless: mode === 'lossless',
              effort: mode === 'maximum' ? 6 : 4,
            });
            break;

          case 'TIFF':
            pipeline = pipeline.tiff({
              quality: mode === 'lossless' ? 100 : quality,
              compression: 'deflate',
            });
            break;

          case 'GIF':
            pipeline = pipeline.gif({
              recompress: true,
              effort: mode === 'maximum' ? 9 : 5,
            });
            break;

          case 'BMP':
            pipeline = pipeline.png({
              quality: mode === 'lossless' ? 100 : quality,
              compressionLevel: 6,
            });
            break;

          default:
            pipeline = pipeline.png({ quality });
            break;
        }

        const compressedBuffer = await pipeline.toBuffer();
        if (compressedBuffer && compressedBuffer.length > 0) {
          return compressedBuffer;
        }
      } catch (err) {
        // Fallback to original buffer if sharp compression fails on edge case
      }
    }

    // Fallback logic if Sharp is unavailable or fails: return valid buffer
    return buffer;
  }
}

export const compressImageService = CompressImageService.getInstance();
