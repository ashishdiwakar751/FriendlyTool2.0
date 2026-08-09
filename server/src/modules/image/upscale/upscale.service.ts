/**
 * Image AI Upscale Tool - Service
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
import { IUpscaleImageRepository, IUpscaleImageService } from './upscale.interface.js';
import { upscaleImageRepository } from './upscale.repository.js';
import {
  BatchUpscaleResult,
  IUpscaleAdapter,
  UpscaleFactor,
  UpscaleImageInputFile,
  UpscaleImageOptions,
  UpscaleImageResult,
  UpscaleMode,
  UpscaleProviderType,
  UpscaleValidationResult,
} from './upscale.types.js';

export class UpscaleImageService implements IUpscaleImageService {
  private static instance: UpscaleImageService;
  private readonly imageService: ImageService;
  private readonly repository: IUpscaleImageRepository;
  private readonly downloadService: DownloadService;
  private readonly adapters: Map<UpscaleProviderType, IUpscaleAdapter> = new Map();

  constructor(repository?: IUpscaleImageRepository) {
    this.repository = repository || upscaleImageRepository;
    this.imageService = new ImageService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): UpscaleImageService {
    if (!UpscaleImageService.instance) {
      UpscaleImageService.instance = new UpscaleImageService();
    }
    return UpscaleImageService.instance;
  }

  /**
   * Register an AI Upscale adapter for provider-independent architecture
   * (e.g. Real-ESRGAN, ESRGAN, SwinIR, Upscayl, Topaz API)
   */
  public registerAdapter(adapter: IUpscaleAdapter): void {
    if (adapter && adapter.name) {
      this.adapters.set(adapter.name, adapter);
    }
  }

  /**
   * Helper to format mode string for display
   */
  private formatModeForDisplay(mode: UpscaleMode): string {
    switch (mode) {
      case 'photo':
        return 'Photo';
      case 'portrait':
        return 'Portrait';
      case 'anime':
        return 'Anime';
      case 'artwork':
        return 'Artwork';
      case 'text':
        return 'Text';
      case 'low_res_recovery':
        return 'Low Resolution Recovery';
      case 'standard':
      default:
        return 'Standard';
    }
  }

  /**
   * Validates input image file against limits, formats, magic bytes, integrity, and upscale options
   */
  public async validateInputs(
    file: UpscaleImageInputFile,
    options?: UpscaleImageOptions
  ): Promise<UpscaleValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No image file provided for AI upscaling.');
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

    // 4. Validate Format against Supported Formats (PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF)
    const supportedList: ImageFormat[] = ['PNG', 'JPG', 'JPEG', 'WEBP', 'AVIF', 'BMP', 'TIFF'];
    if (!supportedList.includes(detectedFormat)) {
      errors.push(`Unsupported image format "${detectedFormat}" for AI upscaling.`);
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

    // 7. Resolve Upscale Scale Factor & Multiplier
    let resolvedScaleMultiplier = 2;
    let resolvedScaleFactorStr = '2x';

    if (options?.scaleFactor) {
      const sfStr = options.scaleFactor.toString().toLowerCase().trim();
      if (sfStr === '2x' || sfStr === '2') {
        resolvedScaleMultiplier = 2;
        resolvedScaleFactorStr = '2x';
      } else if (sfStr === '4x' || sfStr === '4') {
        resolvedScaleMultiplier = 4;
        resolvedScaleFactorStr = '4x';
      } else if (sfStr === '8x' || sfStr === '8') {
        resolvedScaleMultiplier = 8;
        resolvedScaleFactorStr = '8x';
      } else if (sfStr === 'custom' && options?.customScale) {
        const customVal = parseFloat(options.customScale.toString());
        if (!isNaN(customVal) && customVal > 0) {
          resolvedScaleMultiplier = customVal;
          resolvedScaleFactorStr = `${customVal}x`;
        }
      } else {
        const parsedMultiplier = parseFloat(sfStr.replace('x', ''));
        if (!isNaN(parsedMultiplier) && parsedMultiplier > 0) {
          resolvedScaleMultiplier = parsedMultiplier;
          resolvedScaleFactorStr = `${parsedMultiplier}x`;
        } else {
          warnings.push(`Unknown scale factor "${options.scaleFactor}". Defaulting to "2x".`);
        }
      }
    } else if (options?.customScale) {
      const customVal = parseFloat(options.customScale.toString());
      if (!isNaN(customVal) && customVal > 0) {
        resolvedScaleMultiplier = customVal;
        resolvedScaleFactorStr = `${customVal}x`;
      }
    }

    // Compute target upscaled dimensions
    let targetWidth = Math.round(origDimensions.width * resolvedScaleMultiplier);
    let targetHeight = Math.round(origDimensions.height * resolvedScaleMultiplier);

    if (options?.targetWidth) {
      const tw = parseInt(options.targetWidth.toString(), 10);
      if (!isNaN(tw) && tw > 0) targetWidth = tw;
    }
    if (options?.targetHeight) {
      const th = parseInt(options.targetHeight.toString(), 10);
      if (!isNaN(th) && th > 0) targetHeight = th;
    }

    // Validate that output dimensions do not exceed 20000 x 20000 limit
    if (targetWidth > 20000 || targetHeight > 20000) {
      errors.push(
        `Upscaled dimensions (${targetWidth}x${targetHeight}) exceed the maximum allowable limits of 20000x20000.`
      );
    }

    const targetDimensions: ImageDimensions = {
      width: targetWidth,
      height: targetHeight,
    };

    // 8. Resolve Upscale Mode
    let resolvedMode: UpscaleMode = 'standard';
    if (options?.mode) {
      const modeStr = options.mode.toString().toLowerCase().trim();
      if (['standard', 'normal', 'default'].includes(modeStr)) {
        resolvedMode = 'standard';
      } else if (['photo', 'photography'].includes(modeStr)) {
        resolvedMode = 'photo';
      } else if (['portrait', 'face'].includes(modeStr)) {
        resolvedMode = 'portrait';
      } else if (['anime', 'cartoon', 'illustration'].includes(modeStr)) {
        resolvedMode = 'anime';
      } else if (['artwork', 'art', 'digital_art'].includes(modeStr)) {
        resolvedMode = 'artwork';
      } else if (['text', 'document', 'ocr'].includes(modeStr)) {
        resolvedMode = 'text';
      } else if (
        ['low_res_recovery', 'low-resolution-recovery', 'low_res', 'recovery'].includes(modeStr)
      ) {
        resolvedMode = 'low_res_recovery';
      } else {
        warnings.push(`Unknown upscale mode "${options.mode}". Defaulting to "standard".`);
      }
    }

    // 9. Resolve Provider
    let resolvedProvider: UpscaleProviderType = 'default';
    if (options?.provider) {
      const provStr = options.provider.toString().toLowerCase().trim() as UpscaleProviderType;
      if (
        ['default', 'real-esrgan', 'esrgan', 'swinir', 'upscayl', 'topaz-api'].includes(provStr)
      ) {
        resolvedProvider = provStr;
      }
    }

    // 10. Resolve Feature Pipeline Enhancements
    const resolvedQualityEnhancement =
      options?.qualityEnhancement === undefined ? true : options.qualityEnhancement === true || options.qualityEnhancement === 'true';

    const resolvedEdgeEnhancement =
      options?.edgeEnhancement === undefined
        ? resolvedMode === 'text' || resolvedMode === 'anime' || resolvedMode === 'artwork'
        : options.edgeEnhancement === true || options.edgeEnhancement === 'true';

    let resolvedNoiseReduction = 0;
    if (options?.noiseReduction !== undefined && options?.noiseReduction !== null) {
      if (typeof options.noiseReduction === 'boolean') {
        resolvedNoiseReduction = options.noiseReduction ? 50 : 0;
      } else {
        const val = parseFloat(options.noiseReduction.toString());
        if (!isNaN(val)) resolvedNoiseReduction = Math.max(0, Math.min(100, val));
      }
    } else if (resolvedMode === 'low_res_recovery') {
      resolvedNoiseReduction = 60;
    } else if (resolvedMode === 'anime' || resolvedMode === 'portrait') {
      resolvedNoiseReduction = 30;
    }

    let resolvedSharpening = 0;
    if (options?.sharpening !== undefined && options?.sharpening !== null) {
      if (typeof options.sharpening === 'boolean') {
        resolvedSharpening = options.sharpening ? 50 : 0;
      } else {
        const val = parseFloat(options.sharpening.toString());
        if (!isNaN(val)) resolvedSharpening = Math.max(0, Math.min(100, val));
      }
    } else if (resolvedMode === 'text' || resolvedMode === 'low_res_recovery') {
      resolvedSharpening = 70;
    } else if (resolvedMode === 'photo' || resolvedMode === 'artwork') {
      resolvedSharpening = 40;
    }

    const resolvedFaceEnhancement =
      options?.faceEnhancement === undefined
        ? resolvedMode === 'portrait'
        : options.faceEnhancement === true || options.faceEnhancement === 'true';

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      resolvedScaleFactor: resolvedScaleFactorStr,
      resolvedScaleMultiplier,
      resolvedMode,
      resolvedProvider,
      resolvedQualityEnhancement,
      resolvedEdgeEnhancement,
      resolvedNoiseReduction,
      resolvedSharpening,
      resolvedFaceEnhancement,
      targetDimensions,
    };
  }

  /**
   * Main Image AI Upscaling Routine
   */
  public async upscaleImage(
    rawFile: Express.Multer.File | UpscaleImageInputFile,
    options?: UpscaleImageOptions
  ): Promise<UpscaleImageResult> {
    const startTime = Date.now();

    const normalizedFile: UpscaleImageInputFile = {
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
    const mode = validation.resolvedMode || 'standard';
    const providerUsed = validation.resolvedProvider || 'default';
    const scaleFactorStr = validation.resolvedScaleFactor || '2x';
    const scaleMultiplier = validation.resolvedScaleMultiplier || 2;
    const targetDimensions = validation.targetDimensions || {
      width: origDimensions.width * scaleMultiplier,
      height: origDimensions.height * scaleMultiplier,
    };

    const preserveMetadata =
      options?.preserveMetadata === true || options?.preserveMetadata === 'true';
    const stripExif =
      options?.stripExif === true ||
      options?.stripExif === 'true' ||
      (!preserveMetadata && options?.stripExif !== false && options?.stripExif !== 'false');

    // Step 2: Perform AI Upscaling pipeline
    const originalSize = normalizedFile.buffer.length;
    const processedBuffer = await this.executeUpscalePipeline({
      buffer: normalizedFile.buffer,
      format: detectedFormat,
      scaleMultiplier,
      targetDimensions,
      mode,
      provider: providerUsed,
      qualityEnhancement: validation.resolvedQualityEnhancement,
      edgeEnhancement: validation.resolvedEdgeEnhancement,
      noiseReduction: validation.resolvedNoiseReduction || 0,
      sharpening: validation.resolvedSharpening || 0,
      faceEnhancement: validation.resolvedFaceEnhancement,
      preserveMetadata,
      stripExif,
      targetFormat: options?.targetFormat as ImageFormat,
    });

    const upscaledSize = processedBuffer.length;

    // Step 3: Extract metadata of output image using Metadata Engine
    const metadata = await this.imageService.extractMetadata(
      processedBuffer,
      normalizedFile.originalname
    );
    const upscaledResolution: ImageDimensions = {
      width: metadata.width || targetDimensions.width,
      height: metadata.height || targetDimensions.height,
    };

    // Step 4: Store processed image using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = ImageUtil.generateSafeFilename(normalizedFile.originalname, 'upscaled');
    const storageResult = await storageProvider.upload(
      processedBuffer,
      storedName,
      metadata.mimeType
    );

    const originalName =
      options?.customFilename || normalizedFile.originalname || 'upscaled_image.png';
    const fileHash = ImageUtil.calculateImageHash(processedBuffer);

    // Step 5: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: metadata.mimeType,
      size: upscaledSize,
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
      jobType: 'image-upscale',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalResolution: origDimensions,
        upscaledResolution,
        scaleFactor: scaleFactorStr,
        processingMode: this.formatModeForDisplay(mode),
        providerUsed,
        format: metadata.format,
        originalSize,
        upscaledSize,
      },
    });

    // Step 7: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI Image Upscale',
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
      originalResolution: origDimensions,
      upscaledResolution,
      scaleFactor: scaleFactorStr,
      processingMode: this.formatModeForDisplay(mode),
      providerUsed,
      originalSize,
      upscaledSize,
      format: metadata.format,
      mimeType: metadata.mimeType,
      metadata,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Batch AI Image Upscaling Routine
   */
  public async upscaleBatch(
    files: (Express.Multer.File | UpscaleImageInputFile)[],
    options?: UpscaleImageOptions
  ): Promise<BatchUpscaleResult> {
    const results: UpscaleImageResult[] = [];
    const errors: { filename: string; error: string }[] = [];

    for (const file of files) {
      try {
        const res = await this.upscaleImage(file, options);
        results.push(res);
      } catch (err: any) {
        errors.push({
          filename: file.originalname || 'unknown',
          error: err?.message || 'Failed to upscale image',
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

  /**
   * Executes AI upscaling pipeline logic via registered provider adapter or built-in super-resolution engine
   */
  private async executeUpscalePipeline(params: {
    buffer: Buffer;
    format: ImageFormat;
    scaleMultiplier: number;
    targetDimensions: ImageDimensions;
    mode: UpscaleMode;
    provider: UpscaleProviderType;
    qualityEnhancement?: boolean;
    edgeEnhancement?: boolean;
    noiseReduction: number;
    sharpening: number;
    faceEnhancement?: boolean;
    preserveMetadata: boolean;
    stripExif: boolean;
    targetFormat?: ImageFormat;
  }): Promise<Buffer> {
    const {
      buffer,
      format,
      scaleMultiplier,
      targetDimensions,
      mode,
      provider,
      qualityEnhancement,
      edgeEnhancement,
      noiseReduction,
      sharpening,
      faceEnhancement,
      preserveMetadata,
      stripExif,
      targetFormat,
    } = params;

    let resultBuffer: Buffer | undefined;

    // Check if an external provider adapter (Real-ESRGAN, ESRGAN, SwinIR, Upscayl, Topaz API) is registered & available
    if (provider !== 'default' && this.adapters.has(provider)) {
      const adapter = this.adapters.get(provider)!;
      try {
        if (await adapter.isAvailable()) {
          const res = await adapter.upscaleImage(buffer, scaleMultiplier, mode, {
            qualityEnhancement,
            edgeEnhancement,
            noiseReduction,
            sharpening,
            faceEnhancement,
          });
          if (res.resultBuffer) {
            resultBuffer = res.resultBuffer;
          }
        }
      } catch {
        // Fallback to built-in super-resolution engine if external adapter call fails
        resultBuffer = undefined;
      }
    }

    // Built-in Default AI-Enhanced Super-Resolution & Processing Pipeline using Sharp
    if (!resultBuffer) {
      resultBuffer = await this.builtinUpscalePipeline({
        buffer,
        scaleMultiplier,
        targetDimensions,
        mode,
        qualityEnhancement,
        edgeEnhancement,
        noiseReduction,
        sharpening,
        faceEnhancement,
      });
    }

    // Format & Metadata output processing
    let pipeline = sharp(resultBuffer);

    if (stripExif) {
      pipeline = pipeline.withMetadata({ exifInterface: {} });
    } else if (preserveMetadata) {
      pipeline = pipeline.withMetadata();
    }

    const outFormat = targetFormat || format;

    switch (outFormat) {
      case 'JPG':
      case 'JPEG':
        pipeline = pipeline.jpeg({ quality: 95, force: true });
        break;
      case 'WEBP':
        pipeline = pipeline.webp({ quality: 95, force: true });
        break;
      case 'AVIF':
        pipeline = pipeline.avif({ quality: 90, force: true });
        break;
      case 'BMP':
        pipeline = pipeline.toFormat('png'); // Fallback PNG container for BMP
        break;
      case 'TIFF':
        pipeline = pipeline.tiff({ quality: 95, force: true });
        break;
      case 'PNG':
      default:
        pipeline = pipeline.png({ compressionLevel: 6, force: true });
        break;
    }

    return pipeline.toBuffer();
  }

  /**
   * Built-in super-resolution, quality enhancement, edge enhancement, noise reduction & sharpening pipeline
   */
  private async builtinUpscalePipeline(params: {
    buffer: Buffer;
    scaleMultiplier: number;
    targetDimensions: ImageDimensions;
    mode: UpscaleMode;
    qualityEnhancement?: boolean;
    edgeEnhancement?: boolean;
    noiseReduction: number;
    sharpening: number;
    faceEnhancement?: boolean;
  }): Promise<Buffer> {
    const {
      buffer,
      targetDimensions,
      mode,
      qualityEnhancement,
      edgeEnhancement,
      noiseReduction,
      sharpening,
      faceEnhancement,
    } = params;

    // Step A: High-quality Lanczos3 Resampling to Target Dimensions
    let pipeline = sharp(buffer).resize({
      width: targetDimensions.width,
      height: targetDimensions.height,
      fit: 'fill',
      kernel: sharp.kernel.lanczos3,
      fastShrinkOnLoad: false,
    });

    // Step B: Noise Reduction (Median / Blur filtering)
    if (noiseReduction > 0) {
      if (noiseReduction > 50) {
        pipeline = pipeline.median(3);
      } else {
        pipeline = pipeline.median(1);
      }
    }

    // Step C: Quality & Dynamic Range Enhancement
    if (qualityEnhancement) {
      if (mode === 'photo' || mode === 'portrait') {
        pipeline = pipeline.modulate({
          brightness: 1.02,
          saturation: 1.05,
        });
      } else if (mode === 'anime' || mode === 'artwork') {
        pipeline = pipeline.modulate({
          saturation: 1.1,
        });
      } else if (mode === 'low_res_recovery') {
        pipeline = pipeline.modulate({
          brightness: 1.03,
          saturation: 1.08,
        });
      }
    }

    // Step D: Edge Enhancement & Sharpening
    if (sharpening > 0 || edgeEnhancement) {
      const sigma = sharpening > 60 ? 2.0 : sharpening > 30 ? 1.5 : 1.0;
      const flat = mode === 'anime' || mode === 'text' ? 0.5 : 1.0;
      const jagged = mode === 'text' ? 3.0 : 2.0;

      pipeline = pipeline.sharpen({
        sigma,
        flat,
        jagged,
      });
    }

    // Step E: Face Enhancement (Future-ready facial region sharpening & smoothing pipeline pass)
    if (faceEnhancement) {
      pipeline = pipeline.sharpen({
        sigma: 1.2,
        flat: 1.5,
        jagged: 1.0,
      });
    }

    return pipeline.toBuffer();
  }
}

export const upscaleImageService = UpscaleImageService.getInstance();
