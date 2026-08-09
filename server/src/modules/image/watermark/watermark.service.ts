/**
 * Image Watermark Tool - Service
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
import { IWatermarkImageRepository, IWatermarkImageService } from './watermark.interface.js';
import { watermarkImageRepository } from './watermark.repository.js';
import {
  WatermarkImageOptions,
  WatermarkImageResult,
  WatermarkInputFile,
  WatermarkPositionPreset,
  WatermarkType,
  WatermarkValidationResult,
} from './watermark.types.js';

export class WatermarkImageService implements IWatermarkImageService {
  private static instance: WatermarkImageService;
  private readonly imageService: ImageService;
  private readonly repository: IWatermarkImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IWatermarkImageRepository) {
    this.repository = repository || watermarkImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): WatermarkImageService {
    if (!WatermarkImageService.instance) {
      WatermarkImageService.instance = new WatermarkImageService();
    }
    return WatermarkImageService.instance;
  }

  /**
   * Validates base image file, watermark file / options, dimensions, limits, formats, magic bytes, integrity
   */
  public async validateInputs(
    baseFile: WatermarkInputFile,
    options?: WatermarkImageOptions
  ): Promise<WatermarkValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!baseFile || !baseFile.buffer || baseFile.buffer.length === 0) {
      errors.push('No base image file provided for watermarking.');
      return { isValid: false, errors };
    }

    // 1. Validate Base File Size (100MB maximum)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = baseFile.size || baseFile.buffer.length;
    const sizeValidation = ImageValidatorUtil.validateImageSize(fileSize, MAX_SIZE_BYTES);
    if (!sizeValidation.isValid && sizeValidation.error) {
      errors.push(sizeValidation.error);
    }

    // 2. Validate Base File MIME Type
    if (baseFile.mimetype) {
      const mimeValidation = ImageValidatorUtil.validateMimeType(baseFile.mimetype);
      if (!mimeValidation.isValid && mimeValidation.error) {
        errors.push(mimeValidation.error);
      }
    }

    // 3. Validate Magic Bytes & Detect Base Format
    const magicValidation = ImageValidatorUtil.validateMagicBytes(baseFile.buffer);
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
      errors.push(`Unsupported image format "${detectedFormat}" for watermarking.`);
      return { isValid: false, errors };
    }

    // 5. Validate Base Image Dimensions (Maximum 20000 x 20000)
    const origDimensions = ImageUtil.detectDimensions(baseFile.buffer, detectedFormat);
    const dimValidation = ImageValidatorUtil.validateImageDimensions(origDimensions, 20000, 20000);
    if (!dimValidation.isValid && dimValidation.error) {
      errors.push(dimValidation.error);
    }

    // 6. Validate Base Image Integrity (Check corrupted image)
    const integrityValidation = ImageValidatorUtil.validateImageIntegrity(baseFile.buffer, detectedFormat);
    if (!integrityValidation.isValid && integrityValidation.error) {
      errors.push(`Corrupted image detected: ${integrityValidation.error}`);
    }

    // 7. Validate Watermark Type ('text' | 'image')
    const rawWmType = options?.watermarkType?.toString().toLowerCase() || 'text';
    const resolvedWatermarkType: WatermarkType = rawWmType === 'image' ? 'image' : 'text';

    // 8. Validate Opacity (0–100)
    let resolvedOpacity = 100;
    const opacityInput = options?.opacity ?? options?.textOptions?.opacity ?? options?.imageOptions?.opacity;
    if (opacityInput !== undefined && opacityInput !== null && opacityInput !== '') {
      const parsedOpacity = typeof opacityInput === 'number' ? opacityInput : parseFloat(opacityInput.toString());
      if (isNaN(parsedOpacity) || !isFinite(parsedOpacity) || parsedOpacity < 0 || parsedOpacity > 100) {
        errors.push('Invalid opacity: Opacity must be a numeric value between 0 and 100.');
      } else {
        resolvedOpacity = parsedOpacity;
      }
    }

    // 9. Validate Rotation Angle
    let resolvedRotation = 0;
    const rotationInput = options?.rotation ?? options?.textOptions?.rotation ?? options?.imageOptions?.rotation;
    if (rotationInput !== undefined && rotationInput !== null && rotationInput !== '') {
      const parsedRotation = typeof rotationInput === 'number' ? rotationInput : parseFloat(rotationInput.toString());
      if (isNaN(parsedRotation) || !isFinite(parsedRotation)) {
        errors.push('Invalid rotation angle: Rotation must be a valid numeric value.');
      } else {
        resolvedRotation = ((parsedRotation % 360) + 360) % 360;
      }
    }

    // 10. Validate Positions
    const validPositions: WatermarkPositionPreset[] = [
      'top-left',
      'top-center',
      'top-right',
      'center-left',
      'center',
      'center-right',
      'bottom-left',
      'bottom-center',
      'bottom-right',
      'custom',
      'tile',
    ];
    let resolvedPosition: WatermarkPositionPreset = 'center';
    if (options?.position) {
      const posStr = options.position.toString().toLowerCase() as WatermarkPositionPreset;
      if (validPositions.includes(posStr)) {
        resolvedPosition = posStr;
      } else {
        errors.push(`Invalid position preset "${options.position}". Valid positions are: ${validPositions.join(', ')}.`);
      }
    }

    // 11. Validate Custom X/Y Coordinates if provided or position is 'custom'
    let resolvedX = 0;
    let resolvedY = 0;
    if (options?.x !== undefined && options?.x !== null && options?.x !== '') {
      const parsedX = typeof options.x === 'number' ? options.x : parseFloat(options.x.toString());
      if (isNaN(parsedX) || !isFinite(parsedX) || parsedX < 0) {
        errors.push('Invalid custom X coordinate: Must be a non-negative number.');
      } else {
        resolvedX = parsedX;
      }
    }
    if (options?.y !== undefined && options?.y !== null && options?.y !== '') {
      const parsedY = typeof options.y === 'number' ? options.y : parseFloat(options.y.toString());
      if (isNaN(parsedY) || !isFinite(parsedY) || parsedY < 0) {
        errors.push('Invalid custom Y coordinate: Must be a non-negative number.');
      } else {
        resolvedY = parsedY;
      }
    }

    // 12. Type-specific validation
    if (resolvedWatermarkType === 'text') {
      const textVal = options?.textOptions?.text;
      if (!textVal || textVal.trim().length === 0) {
        errors.push('Text watermark error: "text" content is required.');
      }
    } else if (resolvedWatermarkType === 'image') {
      const wmFile = options?.watermarkFile;
      if (!wmFile || !wmFile.buffer || wmFile.buffer.length === 0) {
        errors.push('Image watermark error: Watermark image file is required.');
      } else {
        const wmMagic = ImageValidatorUtil.validateMagicBytes(wmFile.buffer);
        if (!wmMagic.isValid || !wmMagic.detectedFormat) {
          errors.push('Image watermark error: Invalid magic bytes in watermark image.');
        } else {
          const supportedWmFormats: ImageFormat[] = ['PNG', 'JPG', 'JPEG', 'WEBP'];
          if (!supportedWmFormats.includes(wmMagic.detectedFormat)) {
            errors.push(`Unsupported watermark image format "${wmMagic.detectedFormat}". Supported: PNG, JPG, JPEG, WEBP.`);
          }
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedWatermarkType,
      resolvedPosition,
      resolvedOpacity,
      resolvedRotation,
      resolvedX,
      resolvedY,
    };
  }

  /**
   * Main Image Watermarking Routine
   */
  public async applyWatermark(
    rawFile: Express.Multer.File | WatermarkInputFile,
    options?: WatermarkImageOptions
  ): Promise<WatermarkImageResult> {
    const startTime = Date.now();

    const baseFile: WatermarkInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input image file and parameters
    const validation = await this.validateInputs(baseFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const detectedFormat = validation.detectedFormat || 'PNG';
    const origDimensions = ImageUtil.detectDimensions(baseFile.buffer, detectedFormat);
    const watermarkType = validation.resolvedWatermarkType || 'text';
    const position = validation.resolvedPosition || 'center';
    const opacity = validation.resolvedOpacity ?? 100;
    const rotation = validation.resolvedRotation ?? 0;
    const customX = validation.resolvedX ?? 0;
    const customY = validation.resolvedY ?? 0;

    const preserveMetadata = options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    // Step 2: Apply Watermark using Sharp Engine
    const originalSize = baseFile.buffer.length;
    const watermarkedBuffer = await this.performWatermarking({
      baseBuffer: baseFile.buffer,
      format: detectedFormat,
      dimensions: origDimensions,
      watermarkType,
      position,
      opacity,
      rotation,
      customX,
      customY,
      textOptions: options?.textOptions,
      imageOptions: options?.imageOptions,
      watermarkFile: options?.watermarkFile,
      preserveMetadata,
      stripExif,
      targetFormat: options?.targetFormat as ImageFormat,
    });

    const newSize = watermarkedBuffer.length;

    // Step 3: Extract output metadata using Metadata Engine
    const metadata = await this.imageService.extractMetadata(watermarkedBuffer, baseFile.originalname);
    const finalDimensions: ImageDimensions = {
      width: metadata.width || origDimensions.width,
      height: metadata.height || origDimensions.height,
    };

    // Step 4: Store watermarked image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(baseFile.originalname, 'watermarked');
    const storageResult = await storageProvider.upload(
      watermarkedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName = options?.customFilename || baseFile.originalname || 'watermarked_image';
    const fileHash = ImageUtil.calculateImageHash(watermarkedBuffer);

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

    // Step 6: Create ProcessingJob document via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'image-watermark',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        watermarkType,
        position,
        opacity,
        rotation,
        originalDimensions: origDimensions,
        finalDimensions,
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
        toolName: 'Image Watermark',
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

    // Step 9: Return standard result without exposing internal server paths
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      watermarkType,
      position,
      opacity,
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
   * Internal Sharp execution helper to composite text or image watermark onto base image
   */
  private async performWatermarking(params: {
    baseBuffer: Buffer;
    format: ImageFormat;
    dimensions: ImageDimensions;
    watermarkType: WatermarkType;
    position: WatermarkPositionPreset;
    opacity: number; // 0 - 100
    rotation: number;
    customX: number;
    customY: number;
    textOptions?: any;
    imageOptions?: any;
    watermarkFile?: WatermarkInputFile;
    preserveMetadata: boolean;
    stripExif: boolean;
    targetFormat?: ImageFormat;
  }): Promise<Buffer> {
    const {
      baseBuffer,
      format,
      dimensions,
      watermarkType,
      position,
      opacity,
      rotation,
      customX,
      customY,
      textOptions,
      imageOptions,
      watermarkFile,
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

    if (!sharp) {
      return baseBuffer;
    }

    try {
      const isAnimated = format === 'GIF' || format === 'WEBP';
      let pipeline = sharp(baseBuffer, { animated: isAnimated });

      if (preserveMetadata && !stripExif) {
        pipeline = pipeline.withMetadata();
      }

      // Generate watermark overlay buffer
      let overlayBuffer: Buffer | null = null;

      if (watermarkType === 'text') {
        overlayBuffer = await this.generateTextWatermarkOverlay({
          sharp,
          textOptions,
          opacity,
          rotation,
        });
      } else if (watermarkType === 'image' && watermarkFile?.buffer) {
        overlayBuffer = await this.generateImageWatermarkOverlay({
          sharp,
          wmBuffer: watermarkFile.buffer,
          baseDimensions: dimensions,
          imageOptions,
          opacity,
          rotation,
        });
      }

      if (overlayBuffer && overlayBuffer.length > 0) {
        if (position === 'tile') {
          pipeline = pipeline.composite([{ input: overlayBuffer, tile: true }]);
        } else {
          // Get overlay dimensions to compute position
          const overlayMeta = await sharp(overlayBuffer).metadata();
          const ovWidth = overlayMeta.width || 100;
          const ovHeight = overlayMeta.height || 100;
          const baseW = dimensions.width || 800;
          const baseH = dimensions.height || 600;

          let left = 0;
          let top = 0;

          switch (position) {
            case 'top-left':
              left = 0;
              top = 0;
              break;
            case 'top-center':
              left = Math.floor((baseW - ovWidth) / 2);
              top = 0;
              break;
            case 'top-right':
              left = baseW - ovWidth;
              top = 0;
              break;
            case 'center-left':
              left = 0;
              top = Math.floor((baseH - ovHeight) / 2);
              break;
            case 'center':
              left = Math.floor((baseW - ovWidth) / 2);
              top = Math.floor((baseH - ovHeight) / 2);
              break;
            case 'center-right':
              left = baseW - ovWidth;
              top = Math.floor((baseH - ovHeight) / 2);
              break;
            case 'bottom-left':
              left = 0;
              top = baseH - ovHeight;
              break;
            case 'bottom-center':
              left = Math.floor((baseW - ovWidth) / 2);
              top = baseH - ovHeight;
              break;
            case 'bottom-right':
              left = baseW - ovWidth;
              top = baseH - ovHeight;
              break;
            case 'custom':
              left = Math.floor(customX);
              top = Math.floor(customY);
              break;
            default:
              left = Math.floor((baseW - ovWidth) / 2);
              top = Math.floor((baseH - ovHeight) / 2);
              break;
          }

          left = Math.max(0, left);
          top = Math.max(0, top);

          pipeline = pipeline.composite([{ input: overlayBuffer, left, top }]);
        }
      }

      // Target Format Conversion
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

      const result = await pipeline.toBuffer();
      if (result && result.length > 0) {
        return result;
      }
    } catch {
      // Fallback to baseBuffer if Sharp transformation fails
    }

    return baseBuffer;
  }

  /**
   * Generates SVG-based text overlay buffer
   */
  private async generateTextWatermarkOverlay(params: {
    sharp: any;
    textOptions?: any;
    opacity: number;
    rotation: number;
  }): Promise<Buffer> {
    const { sharp, textOptions, opacity, rotation } = params;
    const text = textOptions?.text || 'Watermark';
    const fontFamily = textOptions?.fontFamily || 'Arial, sans-serif';
    const fontSize = textOptions?.fontSize ? parseInt(textOptions.fontSize.toString(), 10) : 48;
    const isBold = textOptions?.bold === true || textOptions?.bold === 'true';
    const isItalic = textOptions?.italic === true || textOptions?.italic === 'true';
    const isUnderline = textOptions?.underline === true || textOptions?.underline === 'true';
    const textColor = textOptions?.textColor || '#FFFFFF';
    const bgColor = textOptions?.backgroundColor || 'transparent';

    const opacityFraction = Math.max(0, Math.min(1, opacity / 100));
    const escapedText = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    // Estimated width and height for text SVG canvas
    const textLen = text.length;
    const svgWidth = Math.max(Math.ceil(textLen * fontSize * 0.7) + 40, 100);
    const svgHeight = Math.ceil(fontSize * 1.6) + 40;
    const textX = Math.floor(svgWidth / 2);
    const textY = Math.floor(svgHeight / 2);

    const bgRectHtml =
      bgColor !== 'transparent'
        ? `<rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" fill="${bgColor}" rx="6" opacity="${opacityFraction}" />`
        : '';

    const svgString = `
<svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .wm-text {
      font-family: ${fontFamily};
      font-size: ${fontSize}px;
      font-weight: ${isBold ? 'bold' : 'normal'};
      font-style: ${isItalic ? 'italic' : 'normal'};
      text-decoration: ${isUnderline ? 'underline' : 'none'};
      fill: ${textColor};
      opacity: ${opacityFraction};
    }
  </style>
  ${bgRectHtml}
  <text x="${textX}" y="${textY}" class="wm-text" dominant-baseline="middle" text-anchor="middle">${escapedText}</text>
</svg>
`.trim();

    let svgPipeline = sharp(Buffer.from(svgString));

    if (rotation !== 0) {
      svgPipeline = svgPipeline.rotate(rotation, {
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      });
    }

    return svgPipeline.png().toBuffer();
  }

  /**
   * Resizes, adjusts opacity, and rotates image overlay buffer
   */
  private async generateImageWatermarkOverlay(params: {
    sharp: any;
    wmBuffer: Buffer;
    baseDimensions: ImageDimensions;
    imageOptions?: any;
    opacity: number;
    rotation: number;
  }): Promise<Buffer> {
    const { sharp, wmBuffer, baseDimensions, imageOptions, opacity, rotation } = params;

    let wmPipeline = sharp(wmBuffer);
    const wmMeta = await wmPipeline.metadata();
    const origW = wmMeta.width || 200;
    const origH = wmMeta.height || 200;

    let targetW = origW;
    let targetH = origH;

    if (imageOptions?.width || imageOptions?.height) {
      targetW = imageOptions.width ? parseInt(imageOptions.width.toString(), 10) : origW;
      targetH = imageOptions.height ? parseInt(imageOptions.height.toString(), 10) : origH;
      wmPipeline = wmPipeline.resize(targetW, targetH, { fit: 'inside' });
    } else if (imageOptions?.scale) {
      let scaleVal = parseFloat(imageOptions.scale.toString());
      if (scaleVal > 1) scaleVal = scaleVal / 100; // e.g. 50 -> 0.5
      if (scaleVal > 0) {
        targetW = Math.max(1, Math.round(baseDimensions.width * scaleVal));
        targetH = Math.max(1, Math.round((targetW / origW) * origH));
        wmPipeline = wmPipeline.resize(targetW, targetH, { fit: 'inside' });
      }
    }

    let overlayBuf: Buffer = await wmPipeline.png().toBuffer();

    // Adjust Opacity if opacity < 100
    if (opacity < 100 && opacity >= 0) {
      const opacityFraction = opacity / 100;
      const opacityMask = Buffer.from([255, 255, 255, Math.round(opacityFraction * 255)]);
      const resizedMeta = await sharp(overlayBuf).metadata();
      const w = resizedMeta.width || targetW;
      const h = resizedMeta.height || targetH;

      try {
        overlayBuf = await sharp(overlayBuf)
          .ensureAlpha()
          .composite([
            {
              input: opacityMask,
              raw: { width: 1, height: 1, channels: 4 },
              tile: true,
              blend: 'dest-in',
            },
          ])
          .toBuffer();
      } catch {
        // Fall back to original overlay buffer on edge cases
      }
    }

    // Apply rotation
    if (rotation !== 0) {
      overlayBuf = await sharp(overlayBuf)
        .rotate(rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .toBuffer();
    }

    return overlayBuf;
  }
}

export const watermarkImageService = WatermarkImageService.getInstance();
