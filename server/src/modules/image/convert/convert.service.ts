/**
 * Image Convert Tool - Service
 * Business logic ONLY.
 * Reuses Image Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine.
 * Do NOT duplicate logic.
 */

import crypto from 'node:crypto';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ImageService } from '../image.service.js';
import { ImageValidatorUtil } from '../image-validator.util.js';
import { ImageUtil } from '../image.util.js';
import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IConvertImageRepository, IConvertImageService } from './convert.interface.js';
import { convertImageRepository } from './convert.repository.js';
import {
  BatchConvertResult,
  ConvertColorSpace,
  ConvertImageInputFile,
  ConvertImageOptions,
  ConvertImageResult,
  ConvertValidationResult,
  ImageConvertInputFormat,
  ImageConvertOutputFormat,
  TransparencyHandling,
} from './convert.types.js';

const SUPPORTED_INPUT_FORMATS: ImageConvertInputFormat[] = [
  'PNG',
  'JPG',
  'JPEG',
  'WEBP',
  'AVIF',
  'BMP',
  'TIFF',
  'GIF',
  'SVG',
  'HEIC',
];

const SUPPORTED_OUTPUT_FORMATS: ImageConvertOutputFormat[] = [
  'PNG',
  'JPG',
  'JPEG',
  'WEBP',
  'AVIF',
  'BMP',
  'TIFF',
  'GIF',
  'PDF',
  'SVG',
];

const FORMAT_MIME_MAP: Record<ImageConvertOutputFormat, string> = {
  PNG: 'image/png',
  JPG: 'image/jpeg',
  JPEG: 'image/jpeg',
  WEBP: 'image/webp',
  AVIF: 'image/avif',
  BMP: 'image/bmp',
  TIFF: 'image/tiff',
  GIF: 'image/gif',
  PDF: 'application/pdf',
  SVG: 'image/svg+xml',
};

export class ConvertImageService implements IConvertImageService {
  private static instance: ConvertImageService;
  private readonly imageService: ImageService;
  private readonly repository: IConvertImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IConvertImageRepository) {
    this.repository = repository || convertImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): ConvertImageService {
    if (!ConvertImageService.instance) {
      ConvertImageService.instance = new ConvertImageService();
    }
    return ConvertImageService.instance;
  }

  /**
   * Validates input image file against limits, formats, magic bytes, integrity, and output pair rules
   */
  public async validateInputs(
    file: ConvertImageInputFile,
    options?: ConvertImageOptions
  ): Promise<ConvertValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for conversion.');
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

    // 4. Validate Format against Supported Input Formats list
    if (!SUPPORTED_INPUT_FORMATS.includes(detectedFormat as ImageConvertInputFormat)) {
      errors.push(`Unsupported input image format "${detectedFormat}" for conversion.`);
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

    // 7. Validate Target Output Format
    const targetFormatStr = (options?.targetFormat || 'PNG').toString().toUpperCase() as ImageConvertOutputFormat;
    if (!SUPPORTED_OUTPUT_FORMATS.includes(targetFormatStr)) {
      errors.push(`Unsupported target format "${targetFormatStr}". Allowed output formats: ${SUPPORTED_OUTPUT_FORMATS.join(', ')}.`);
    }

    // 8. Validate Conversion Pair Rules
    if (detectedFormat !== 'SVG' && targetFormatStr === 'SVG') {
      errors.push(`Unsupported conversion pair: Cannot convert raster image (${detectedFormat}) to vector SVG format.`);
    }

    // 9. Resolve Quality (1 - 100)
    let resolvedQuality = 85;
    if (options?.quality !== undefined && options?.quality !== null && options?.quality !== '') {
      const q = typeof options.quality === 'number' ? options.quality : parseInt(options.quality.toString(), 10);
      if (isNaN(q) || q < 1 || q > 100) {
        errors.push('Invalid quality parameter: Must be an integer between 1 and 100.');
      } else {
        resolvedQuality = q;
      }
    }

    const resolvedLossless = options?.lossless === true || options?.lossless === 'true';
    const resolvedPreserveMetadata = options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const resolvedStripExif = options?.stripExif === true || options?.stripExif === 'true';
    const resolvedColorSpace = (options?.colorSpace?.toString().toLowerCase() as ConvertColorSpace) || 'srgb';

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedTargetFormat: targetFormatStr,
      resolvedQuality,
      resolvedLossless,
      resolvedColorSpace,
      resolvedPreserveMetadata,
      resolvedStripExif,
    };
  }

  /**
   * Converts a single image file according to requested options
   */
  public async convertImage(
    file: Express.Multer.File | ConvertImageInputFile,
    options?: ConvertImageOptions
  ): Promise<ConvertImageResult> {
    const startTime = Date.now();

    const inputFile: ConvertImageInputFile = {
      originalname: file.originalname || 'image.png',
      buffer: file.buffer,
      mimetype: file.mimetype || 'image/png',
      size: file.size || file.buffer.length,
    };

    // 1. Validate inputs
    const validation = await this.validateInputs(inputFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Image conversion validation failed: ${validation.errors.join('; ')}`
      );
    }

    const sourceFormat = validation.detectedFormat || 'PNG';
    const targetFormat = validation.resolvedTargetFormat || 'PNG';
    const quality = validation.resolvedQuality ?? 85;
    const lossless = validation.resolvedLossless ?? false;
    const colorSpace = validation.resolvedColorSpace || 'srgb';
    const preserveMetadata = validation.resolvedPreserveMetadata ?? false;
    const stripExif = validation.resolvedStripExif ?? false;
    const preserveAnimated = options?.preserveAnimated === true || options?.preserveAnimated === 'true';
    const backgroundColor = options?.backgroundColor || '#FFFFFF';

    const originalMetadata = await this.imageService.extractMetadata(inputFile.buffer, inputFile.originalname);

    let convertedBuffer: Buffer;
    let targetMimeType = FORMAT_MIME_MAP[targetFormat] || 'image/png';

    // 2. Perform Image Format Conversion Logic
    if (targetFormat === 'PDF') {
      // PDF Conversion via Sharp rendering to PNG + pdf-lib embedding
      let pngBuffer: Buffer;
      let sharpPipeline = sharp(inputFile.buffer, { animated: false });
      if (colorSpace === 'gray' || colorSpace === 'grayscale' || colorSpace === 'b-w') {
        sharpPipeline = sharpPipeline.grayscale();
      } else if (colorSpace && colorSpace !== 'srgb' && colorSpace !== 'rgb') {
        sharpPipeline = sharpPipeline.toColorspace(colorSpace);
      }
      pngBuffer = await sharpPipeline.png({ quality: 95 }).toBuffer();

      const pdfDoc = await PDFDocument.create();
      const embeddedImage = await pdfDoc.embedPng(pngBuffer);
      const page = pdfDoc.addPage([originalMetadata.width, originalMetadata.height]);
      page.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: originalMetadata.width,
        height: originalMetadata.height,
      });

      convertedBuffer = Buffer.from(await pdfDoc.save());
      targetMimeType = 'application/pdf';
    } else if (sourceFormat === 'SVG' && targetFormat === 'SVG') {
      // SVG to SVG pass-through / optimization
      convertedBuffer = inputFile.buffer;
    } else {
      // Standard raster conversion via Sharp
      let sharpPipeline = sharp(inputFile.buffer, { animated: preserveAnimated });

      // Handle Color Space Conversion
      if (colorSpace === 'gray' || colorSpace === 'grayscale' || colorSpace === 'b-w') {
        sharpPipeline = sharpPipeline.grayscale();
      } else if (colorSpace && colorSpace !== 'srgb' && colorSpace !== 'rgb') {
        try {
          sharpPipeline = sharpPipeline.toColorspace(colorSpace);
        } catch {
          // Fall back gracefully if color space conversion is not supported for specific profile
        }
      }

      // Handle Transparency / Alpha Channel
      const formatsNoAlpha: ImageConvertOutputFormat[] = ['JPG', 'JPEG', 'BMP'];
      const forceFlatten =
        options?.transparencyHandling === 'flatten' || options?.transparencyHandling === 'remove';

      if (formatsNoAlpha.includes(targetFormat) || forceFlatten) {
        sharpPipeline = sharpPipeline.flatten({ background: backgroundColor });
      }

      // Handle Metadata / EXIF
      if (preserveMetadata && !stripExif) {
        sharpPipeline = sharpPipeline.withMetadata();
      }

      // Apply Format Specific Sharp Renderers
      switch (targetFormat) {
        case 'PNG':
          sharpPipeline = sharpPipeline.png({
            quality,
            compressionLevel: 9,
            palette: lossless,
          });
          break;
        case 'JPG':
        case 'JPEG':
          sharpPipeline = sharpPipeline.jpeg({
            quality,
            mozjpeg: true,
          });
          break;
        case 'WEBP':
          sharpPipeline = sharpPipeline.webp({
            quality,
            lossless,
          });
          break;
        case 'AVIF':
          sharpPipeline = sharpPipeline.avif({
            quality,
            lossless,
          });
          break;
        case 'TIFF':
          sharpPipeline = sharpPipeline.tiff({
            quality,
            compression: 'deflate',
          });
          break;
        case 'GIF':
          sharpPipeline = sharpPipeline.gif({
            reuse: true,
          });
          break;
        case 'BMP':
          sharpPipeline = sharpPipeline.toFormat('bmp');
          break;
        case 'SVG':
          // Rendering raster SVG via sharp render
          sharpPipeline = sharpPipeline.toFormat('svg' as unknown as sharp.AvailableFormatInfo);
          break;
        default:
          sharpPipeline = sharpPipeline.png({ quality });
          break;
      }

      convertedBuffer = await sharpPipeline.toBuffer();
    }

    // 3. Extract output metadata
    let outputMetadata: ImageMetadata;
    if (targetFormat === 'PDF') {
      outputMetadata = {
        format: 'PDF' as unknown as ImageFormat,
        mimeType: 'application/pdf',
        width: originalMetadata.width,
        height: originalMetadata.height,
        space: 'srgb',
        channels: 3,
        hasAlpha: false,
        sizeBytes: convertedBuffer.length,
        hash: ImageUtil.calculateImageHash(convertedBuffer),
      };
    } else {
      outputMetadata = await this.imageService.extractMetadata(convertedBuffer);
    }

    // 4. Generate Storage File & Upload
    const outputExtension = targetFormat.toLowerCase();
    const baseName = options?.customFilename
      ? options.customFilename.replace(/\.[^/.]+$/, '')
      : inputFile.originalname.replace(/\.[^/.]+$/, '');
    const filename = `${baseName}_converted_${Date.now()}.${outputExtension}`;

    const storageEngine = StorageFactory.getStorageEngine();
    const storedFile = await storageEngine.uploadFile(
      convertedBuffer,
      filename,
      targetMimeType
    );

    // 5. Create File Document in DB
    const fileId = crypto.randomUUID();
    const createdFile = await this.repository.createOutputFile({
      fileId,
      filename,
      originalName: inputFile.originalname,
      mimeType: targetMimeType,
      size: convertedBuffer.length,
      path: storedFile.path,
      storageProvider: storedFile.provider || 'LOCAL',
      userId: options?.userId,
      isPublic: false,
      metadata: {
        width: outputMetadata.width,
        height: outputMetadata.height,
        format: targetFormat,
        sourceFormat,
        quality,
        lossless,
        colorSpace,
        processingType: 'image-convert',
      },
    });

    // 6. Create ProcessingJob Document in DB
    const jobId = crypto.randomUUID();
    await this.repository.createProcessingJob({
      jobId,
      userId: options?.userId,
      fileId: createdFile.fileId || fileId,
      jobType: 'IMAGE_CONVERT',
      status: 'COMPLETED',
      inputParameters: {
        sourceFormat,
        targetFormat,
        quality,
        lossless,
        colorSpace,
        preserveMetadata,
        stripExif,
        originalSizeBytes: inputFile.buffer.length,
      },
      outputResult: {
        convertedSizeBytes: convertedBuffer.length,
        dimensions: {
          width: outputMetadata.width,
          height: outputMetadata.height,
        },
      },
      processingTimeMs: Date.now() - startTime,
    });

    // 7. Create History Record in DB
    await this.repository.createHistoryEntry({
      userId: options?.userId,
      fileId: createdFile.fileId || fileId,
      action: 'IMAGE_CONVERT',
      details: {
        sourceFormat,
        targetFormat,
        originalSize: inputFile.buffer.length,
        convertedSize: convertedBuffer.length,
        quality,
      },
      ipAddress: options?.ipAddress,
      userAgent: options?.device || options?.browser,
    });

    // 8. Generate Download Token & URL
    const downloadToken = this.downloadService.createDownloadToken(
      createdFile.fileId || fileId,
      options?.userId
    );
    const downloadUrl = `/api/v1/download/${downloadToken}`;
    const processingTimeMs = Date.now() - startTime;

    return {
      jobId,
      fileId: createdFile.fileId || fileId,
      filename,
      sourceFormat,
      targetFormat,
      originalSize: inputFile.buffer.length,
      convertedSize: convertedBuffer.length,
      originalDimensions: {
        width: originalMetadata.width,
        height: originalMetadata.height,
      },
      finalDimensions: {
        width: outputMetadata.width,
        height: outputMetadata.height,
      },
      mimeType: targetMimeType,
      quality,
      lossless,
      colorSpace,
      metadataPreserved: preserveMetadata,
      exifStripped: stripExif,
      outputMetadata,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Batch processes multiple image files for conversion
   */
  public async convertBatch(
    files: (Express.Multer.File | ConvertImageInputFile)[],
    options?: ConvertImageOptions
  ): Promise<BatchConvertResult> {
    if (!files || files.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No image files provided for batch conversion.');
    }

    const results: ConvertImageResult[] = [];
    const errors: { filename: string; error: string }[] = [];

    for (const file of files) {
      try {
        const res = await this.convertImage(file, options);
        results.push(res);
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error during conversion';
        errors.push({
          filename: file.originalname || 'unknown',
          error: errorMsg,
        });
      }
    }

    return {
      totalFiles: files.length,
      successful: results.length,
      failed: errors.length,
      results,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
}

export const convertImageService = ConvertImageService.getInstance();
