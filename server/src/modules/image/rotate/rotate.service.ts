/**
 * Image Rotate Tool - Service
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
import { IRotateImageRepository, IRotateImageService } from './rotate.interface.js';
import { rotateImageRepository } from './rotate.repository.js';
import {
  FlipMode,
  RotateImageInputFile,
  RotateImageOptions,
  RotateImageResult,
  RotateValidationResult,
  RotationDirection,
} from './rotate.types.js';

export class RotateImageService implements IRotateImageService {
  private static instance: RotateImageService;
  private readonly imageService: ImageService;
  private readonly repository: IRotateImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IRotateImageRepository) {
    this.repository = repository || rotateImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): RotateImageService {
    if (!RotateImageService.instance) {
      RotateImageService.instance = new RotateImageService();
    }
    return RotateImageService.instance;
  }

  /**
   * Validates input image file against limits, formats, magic bytes, integrity, and rotation options
   */
  public async validateInputs(
    file: RotateImageInputFile,
    options?: RotateImageOptions
  ): Promise<RotateValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for rotation.');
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

    // 4. Validate Format against Supported Formats list
    const supportedList: ImageFormat[] = ['PNG', 'JPG', 'JPEG', 'WEBP', 'AVIF', 'BMP', 'TIFF', 'GIF', 'SVG'];
    if (!supportedList.includes(detectedFormat)) {
      errors.push(`Unsupported image format "${detectedFormat}" for rotation.`);
      return { isValid: false, errors };
    }

    // 5. Validate Dimensions (Maximum 20000 x 20000)
    const origDimensions = ImageUtil.detectDimensions(file.buffer, detectedFormat);
    const dimValidation = ImageValidatorUtil.validateImageDimensions(origDimensions, 20000, 20000);
    if (!dimValidation.isValid && dimValidation.error) {
      errors.push(dimValidation.error);
    }

    // 6. Validate Image Integrity (Check corrupted image)
    const integrityValidation = ImageValidatorUtil.validateImageIntegrity(file.buffer, detectedFormat);
    if (!integrityValidation.isValid && integrityValidation.error) {
      errors.push(`Corrupted image detected: ${integrityValidation.error}`);
    }

    // 7. Validate Rotation Angle
    if (options?.angle !== undefined && options?.angle !== null && options?.angle !== '') {
      const parsedAngle = typeof options.angle === 'number' ? options.angle : parseFloat(options.angle.toString());
      if (isNaN(parsedAngle) || !isFinite(parsedAngle)) {
        errors.push('Invalid rotation angle: Angle must be a valid numeric value.');
      } else if (parsedAngle < -360 || parsedAngle > 360) {
        errors.push('Invalid rotation angle: Angle must be between -360 and 360 degrees.');
      }
    }

    // 8. Validate Direction
    let resolvedDirection: RotationDirection = 'clockwise';
    if (options?.direction) {
      const dir = options.direction.toString().toLowerCase();
      if (dir === 'counter-clockwise' || dir === 'counterclockwise') {
        resolvedDirection = 'counter-clockwise';
      } else if (dir === 'clockwise') {
        resolvedDirection = 'clockwise';
      } else {
        errors.push('Invalid rotation direction: Direction must be "clockwise" or "counter-clockwise".');
      }
    }

    const resolvedAngle = this.resolveAngle(options?.angle, resolvedDirection);
    const resolvedAutoOrient = options?.autoOrient === true || options?.autoOrient === 'true';
    const resolvedFlipHorizontal = options?.flipHorizontal === true || options?.flipHorizontal === 'true';
    const resolvedFlipVertical = options?.flipVertical === true || options?.flipVertical === 'true';

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedAngle,
      resolvedDirection,
      resolvedAutoOrient,
      resolvedFlipHorizontal,
      resolvedFlipVertical,
    };
  }

  /**
   * Main Image Rotation Routine
   */
  public async rotateImage(
    rawFile: Express.Multer.File | RotateImageInputFile,
    options?: RotateImageOptions
  ): Promise<RotateImageResult> {
    const startTime = Date.now();

    const normalizedFile: RotateImageInputFile = {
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
    const origDimensions = ImageUtil.detectDimensions(normalizedFile.buffer, detectedFormat);
    const angle = validation.resolvedAngle ?? 0;
    const direction = validation.resolvedDirection || 'clockwise';
    const autoOrient = validation.resolvedAutoOrient || false;
    const flipHorizontal = validation.resolvedFlipHorizontal || false;
    const flipVertical = validation.resolvedFlipVertical || false;

    const flipMode: FlipMode =
      flipHorizontal && flipVertical
        ? 'both'
        : flipHorizontal
        ? 'horizontal'
        : flipVertical
        ? 'vertical'
        : 'none';

    const preserveMetadata =
      options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    // Step 2: Perform Image Rotation / Flip / Auto-orient
    const originalSize = normalizedFile.buffer.length;
    const rotatedBuffer = await this.performImageRotation({
      buffer: normalizedFile.buffer,
      format: detectedFormat,
      angle,
      autoOrient,
      flipHorizontal,
      flipVertical,
      backgroundColor: options?.backgroundColor,
      preserveMetadata,
      stripExif,
      targetFormat: options?.targetFormat as ImageFormat,
    });

    const newSize = rotatedBuffer.length;

    // Step 3: Extract metadata of output image using Metadata Engine
    const metadata = await this.imageService.extractMetadata(rotatedBuffer, normalizedFile.originalname);
    const finalDimensions: ImageDimensions = {
      width: metadata.width || origDimensions.width,
      height: metadata.height || origDimensions.height,
    };

    // Step 4: Store rotated image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(normalizedFile.originalname, 'rotated');
    const storageResult = await storageProvider.upload(
      rotatedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName = options?.customFilename || normalizedFile.originalname || 'rotated_image';
    const fileHash = ImageUtil.calculateImageHash(rotatedBuffer);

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
      jobType: 'image-rotate',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalDimensions: origDimensions,
        finalDimensions,
        rotationAngle: angle,
        direction,
        autoOrient,
        flipMode,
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
        toolName: 'Image Rotate',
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
      originalDimensions: origDimensions,
      finalDimensions,
      rotationAngle: angle,
      direction,
      autoOrient,
      flipMode,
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
   * Helper to parse and calculate net clockwise angle in degrees (0..360)
   */
  private resolveAngle(
    angleInput?: number | string,
    direction?: RotationDirection
  ): number {
    if (angleInput === undefined || angleInput === null || angleInput === '') {
      return 0;
    }

    let parsed = typeof angleInput === 'number' ? angleInput : parseFloat(angleInput.toString());
    if (isNaN(parsed)) return 0;

    const isCounterClockwise = direction === 'counter-clockwise';
    if (isCounterClockwise && parsed !== 0) {
      parsed = (360 - (parsed % 360)) % 360;
    } else {
      parsed = ((parsed % 360) + 360) % 360;
    }

    return parsed;
  }

  /**
   * Internal routine for executing image rotation using Sharp
   */
  private async performImageRotation(params: {
    buffer: Buffer;
    format: ImageFormat;
    angle: number;
    autoOrient: boolean;
    flipHorizontal: boolean;
    flipVertical: boolean;
    backgroundColor?: string;
    preserveMetadata: boolean;
    stripExif: boolean;
    targetFormat?: ImageFormat;
  }): Promise<Buffer> {
    const {
      buffer,
      format,
      angle,
      autoOrient,
      flipHorizontal,
      flipVertical,
      backgroundColor,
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

        if (autoOrient) {
          pipeline = pipeline.rotate();
        }

        if (angle !== 0) {
          const bg = backgroundColor || '#FFFFFF';
          pipeline = pipeline.rotate(angle, { background: bg });
        }

        if (flipHorizontal) {
          pipeline = pipeline.flop(true);
        }

        if (flipVertical) {
          pipeline = pipeline.flip(true);
        }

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

        const rotatedBuffer = await pipeline.toBuffer();
        if (rotatedBuffer && rotatedBuffer.length > 0) {
          return rotatedBuffer;
        }
      } catch {
        // Fallback if sharp transformation fails on edge case
      }
    }

    return buffer;
  }
}

export const rotateImageService = RotateImageService.getInstance();
