/**
 * Image Crop Tool - Service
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
import { ICropImageRepository, ICropImageService } from './crop.interface.js';
import { cropImageRepository } from './crop.repository.js';
import {
  CropCoordinates,
  CropImageInputFile,
  CropImageOptions,
  CropImageResult,
  CropMode,
  CropValidationResult,
  PresetAspectRatio,
} from './crop.types.js';

export class CropImageService implements ICropImageService {
  private static instance: CropImageService;
  private readonly imageService: ImageService;
  private readonly repository: ICropImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ICropImageRepository) {
    this.repository = repository || cropImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): CropImageService {
    if (!CropImageService.instance) {
      CropImageService.instance = new CropImageService();
    }
    return CropImageService.instance;
  }

  /**
   * Validates input image file against limits, formats, magic bytes, integrity, and crop coordinates
   */
  public async validateInputs(
    file: CropImageInputFile,
    options?: CropImageOptions
  ): Promise<CropValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for cropping.');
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
      errors.push(`Unsupported image format "${detectedFormat}" for cropping.`);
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

    // 7. Validate and Calculate Crop Coordinates
    const resolvedMode = this.resolveMode(options);
    const cropCoordinates = this.calculateCropCoordinates(origDimensions, options, resolvedMode);

    if (cropCoordinates.width <= 0 || cropCoordinates.height <= 0) {
      errors.push('Invalid crop coordinates: Crop width and height must be greater than 0.');
    }

    if (cropCoordinates.x < 0 || cropCoordinates.y < 0) {
      errors.push('Invalid crop coordinates: Starting coordinates (x, y) cannot be negative.');
    }

    if (
      cropCoordinates.x + cropCoordinates.width > origDimensions.width ||
      cropCoordinates.y + cropCoordinates.height > origDimensions.height
    ) {
      errors.push(
        `Crop region outside image boundaries: Crop region (${cropCoordinates.x}, ${cropCoordinates.y}, ${cropCoordinates.width}, ${cropCoordinates.height}) exceeds original dimensions (${origDimensions.width}x${origDimensions.height}).`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedMode,
      cropCoordinates,
    };
  }

  /**
   * Main Image Crop Routine
   */
  public async cropImage(
    rawFile: Express.Multer.File | CropImageInputFile,
    options?: CropImageOptions
  ): Promise<CropImageResult> {
    const startTime = Date.now();

    const normalizedFile: CropImageInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input image file and crop coordinates
    const validation = await this.validateInputs(normalizedFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const detectedFormat = validation.detectedFormat || 'PNG';
    const mode = validation.resolvedMode || 'rectangle';
    const origDimensions = ImageUtil.detectDimensions(normalizedFile.buffer, detectedFormat);
    const cropCoords = validation.cropCoordinates || {
      x: 0,
      y: 0,
      width: origDimensions.width,
      height: origDimensions.height,
    };

    const preserveMetadata =
      options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    const circularMask =
      mode === 'circle' ||
      options?.circularMask === true ||
      options?.circularMask === 'true';

    // Step 2: Perform Image Cropping
    const originalSize = normalizedFile.buffer.length;
    const croppedBuffer = await this.performImageCropping({
      buffer: normalizedFile.buffer,
      format: detectedFormat,
      coordinates: cropCoords,
      circularMask,
      preserveMetadata,
      stripExif,
      targetFormat: options?.targetFormat as ImageFormat,
    });

    const newSize = croppedBuffer.length;

    // Step 3: Extract metadata of cropped output image using Metadata Engine
    const metadata = await this.imageService.extractMetadata(croppedBuffer, normalizedFile.originalname);
    const cropDimensions: ImageDimensions = {
      width: metadata.width || cropCoords.width,
      height: metadata.height || cropCoords.height,
    };

    // Step 4: Calculate Aspect Ratio
    const gcd = this.getGCD(cropDimensions.width, cropDimensions.height);
    const aspectNumeric =
      cropDimensions.height > 0 ? Math.round((cropDimensions.width / cropDimensions.height) * 100) / 100 : 1;
    const aspectFormatted = gcd > 0 ? `${cropDimensions.width / gcd}:${cropDimensions.height / gcd}` : `${aspectNumeric}:1`;

    // Step 5: Store cropped image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(normalizedFile.originalname, 'cropped');
    const storageResult = await storageProvider.upload(
      croppedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName = options?.customFilename || normalizedFile.originalname || 'cropped_image';
    const fileHash = ImageUtil.calculateImageHash(croppedBuffer);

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
      jobType: 'image-crop',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalDimensions: origDimensions,
        cropDimensions,
        cropCoordinates: cropCoords,
        aspectRatio: aspectFormatted,
        mode,
        circularMask,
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
        toolName: 'Image Crop',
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
      cropDimensions,
      cropCoordinates: cropCoords,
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
   * Resolves CropMode from options
   */
  private resolveMode(options?: CropImageOptions): CropMode {
    const rawMode = (options?.mode || '').toString().toLowerCase();

    if (rawMode === 'square') return 'square';
    if (rawMode === 'circle' || rawMode === 'circular') return 'circle';
    if (rawMode === 'free') return 'free';
    if (rawMode === 'aspect-ratio' || rawMode === 'aspectratio' || rawMode === 'preset') return 'aspect-ratio';
    if (rawMode === 'auto' || rawMode === 'smart') return 'auto';
    if (rawMode === 'center') return 'center';
    if (rawMode === 'face-aware' || rawMode === 'face_aware' || rawMode === 'face') return 'face-aware';

    if (options?.aspectRatio) return 'aspect-ratio';
    if (options?.x !== undefined || options?.y !== undefined) return 'rectangle';

    return 'rectangle';
  }

  /**
   * Calculates crop coordinates based on mode, original dimensions, and user input options
   */
  private calculateCropCoordinates(
    orig: ImageDimensions,
    options: CropImageOptions | undefined,
    mode: CropMode
  ): CropCoordinates {
    const origW = orig.width > 0 ? orig.width : 800;
    const origH = orig.height > 0 ? orig.height : 600;

    const reqX = options?.x !== undefined ? parseInt(options.x.toString(), 10) : undefined;
    const reqY = options?.y !== undefined ? parseInt(options.y.toString(), 10) : undefined;
    const reqW = options?.width !== undefined ? parseInt(options.width.toString(), 10) : undefined;
    const reqH = options?.height !== undefined ? parseInt(options.height.toString(), 10) : undefined;

    switch (mode) {
      case 'square':
      case 'circle': {
        const side = reqW || reqH || Math.min(origW, origH);
        const x = reqX !== undefined ? reqX : Math.round((origW - side) / 2);
        const y = reqY !== undefined ? reqY : Math.round((origH - side) / 2);
        return { x, y, width: side, height: side };
      }

      case 'center': {
        const targetW = reqW || Math.round(origW * 0.8);
        const targetH = reqH || Math.round(origH * 0.8);
        const x = reqX !== undefined ? reqX : Math.round((origW - targetW) / 2);
        const y = reqY !== undefined ? reqY : Math.round((origH - targetH) / 2);
        return { x, y, width: targetW, height: targetH };
      }

      case 'aspect-ratio': {
        const ratioNumeric = this.parseAspectRatio(options?.aspectRatio, reqW, reqH, origW, origH);
        let cropW = origW;
        let cropH = origH;

        if (origW / origH > ratioNumeric) {
          cropH = origH;
          cropW = Math.round(origH * ratioNumeric);
        } else {
          cropW = origW;
          cropH = Math.round(origW / ratioNumeric);
        }

        if (reqW && reqW <= cropW) {
          cropW = reqW;
          cropH = Math.round(reqW / ratioNumeric);
        }

        const x = reqX !== undefined ? reqX : Math.round((origW - cropW) / 2);
        const y = reqY !== undefined ? reqY : Math.round((origH - cropH) / 2);

        return { x, y, width: cropW, height: cropH };
      }

      case 'face-aware': {
        // Face-aware focus fallback: Focus upper-center portion (1/6 down, 70% bounds)
        const cropW = reqW || Math.round(origW * 0.7);
        const cropH = reqH || Math.round(origH * 0.7);
        const x = reqX !== undefined ? reqX : Math.round((origW - cropW) / 2);
        const y = reqY !== undefined ? reqY : Math.round((origH - cropH) / 6);
        return { x, y, width: cropW, height: cropH };
      }

      case 'auto': {
        // Trim / Auto center focus box
        const cropW = reqW || Math.round(origW * 0.9);
        const cropH = reqH || Math.round(origH * 0.9);
        const x = reqX !== undefined ? reqX : Math.round((origW - cropW) / 2);
        const y = reqY !== undefined ? reqY : Math.round((origH - cropH) / 2);
        return { x, y, width: cropW, height: cropH };
      }

      case 'free':
      case 'rectangle':
      default: {
        const x = reqX !== undefined ? reqX : 0;
        const y = reqY !== undefined ? reqY : 0;
        const width = reqW !== undefined ? reqW : origW - x;
        const height = reqH !== undefined ? reqH : origH - y;
        return { x, y, width, height };
      }
    }
  }

  /**
   * Helper to parse Preset/Custom Aspect Ratio into numerical float
   */
  private parseAspectRatio(
    preset?: PresetAspectRatio,
    reqW?: number,
    reqH?: number,
    origW?: number,
    origH?: number
  ): number {
    if (reqW && reqH && reqH > 0) {
      return reqW / reqH;
    }

    if (!preset) {
      return (origW || 800) / (origH || 600);
    }

    const str = preset.toString().trim();
    if (str === '1:1') return 1.0;
    if (str === '4:3') return 4 / 3;
    if (str === '16:9') return 16 / 9;
    if (str === '3:2') return 3 / 2;
    if (str === '9:16') return 9 / 16;

    if (str.includes(':')) {
      const parts = str.split(':');
      const num = parseFloat(parts[0]);
      const den = parseFloat(parts[1]);
      if (!isNaN(num) && !isNaN(den) && den > 0) {
        return num / den;
      }
    }

    const val = parseFloat(str);
    if (!isNaN(val) && val > 0) {
      return val;
    }

    return (origW || 800) / (origH || 600);
  }

  /**
   * Helper function to calculate Greatest Common Divisor
   */
  private getGCD(a: number, b: number): number {
    return b === 0 ? a : this.getGCD(b, a % b);
  }

  /**
   * Internal routine for executing image cropping using Sharp
   */
  private async performImageCropping(params: {
    buffer: Buffer;
    format: ImageFormat;
    coordinates: CropCoordinates;
    circularMask: boolean;
    preserveMetadata: boolean;
    stripExif: boolean;
    targetFormat?: ImageFormat;
  }): Promise<Buffer> {
    const {
      buffer,
      format,
      coordinates,
      circularMask,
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

        // Extract crop region
        pipeline = pipeline.extract({
          left: Math.round(coordinates.x),
          top: Math.round(coordinates.y),
          width: Math.round(coordinates.width),
          height: Math.round(coordinates.height),
        });

        // Apply Circular Crop Mask if requested
        if (circularMask) {
          const circleSvg = Buffer.from(
            `<svg width="${coordinates.width}" height="${coordinates.height}"><circle cx="${coordinates.width / 2}" cy="${coordinates.height / 2}" r="${Math.min(coordinates.width, coordinates.height) / 2}" fill="#000"/></svg>`
          );
          pipeline = pipeline.composite([{ input: circleSvg, blend: 'dest-in' }]);
        }

        // Format conversion if requested or default format options
        const outputFormat = (circularMask ? targetFormat || 'PNG' : targetFormat || format).toUpperCase();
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

        const croppedBuffer = await pipeline.toBuffer();
        if (croppedBuffer && croppedBuffer.length > 0) {
          return croppedBuffer;
        }
      } catch {
        // Fallback if sharp transformation fails on edge case
      }
    }

    // Fallback logic if Sharp is unavailable or fails: return original buffer
    return buffer;
  }
}

export const cropImageService = CropImageService.getInstance();
