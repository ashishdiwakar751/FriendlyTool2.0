/**
 * Image Foundation Service - Reusable Image Foundation Service
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { IImageService } from './image.interface.js';
import {
  ImageDimensions,
  ImageFormat,
  ImageMemoryEstimate,
  ImageMetadata,
  ImageValidationRule,
  ImageValidationResult,
  LoadedImage,
} from './image.types.js';
import { ImageUtil } from './image.util.js';
import { ImageValidatorUtil } from './image-validator.util.js';

export class ImageService implements IImageService {
  /**
   * Loads an image from a Buffer or file path, validating and extracting metadata
   */
  public async loadImage(
    input: Buffer | string,
    originalName?: string
  ): Promise<LoadedImage> {
    let buffer: Buffer;
    let fileName = originalName || 'unnamed_image.png';

    if (typeof input === 'string') {
      fileName = originalName || path.basename(input);
      buffer = await fs.readFile(input);
    } else if (Buffer.isBuffer(input)) {
      buffer = input;
    } else {
      throw new Error('Invalid image input: expected Buffer or file path string.');
    }

    const validation = await this.validate(buffer);
    if (!validation.isValid) {
      throw new Error(`Failed to load image: ${validation.errors.join('; ')}`);
    }

    const metadata = await this.extractMetadata(buffer, fileName);
    const id = ImageUtil.generateImageUuid();
    const safeName = ImageUtil.generateSafeFilename(fileName);

    return {
      id,
      originalName: fileName,
      safeName,
      mimeType: metadata.mimeType,
      format: metadata.format,
      buffer,
      sizeBytes: buffer.length,
      dimensions: {
        width: metadata.width,
        height: metadata.height,
      },
      metadata,
    };
  }

  /**
   * Validates an image Buffer or LoadedImage against rules
   */
  public async validate(
    image: LoadedImage | Buffer,
    rules?: Partial<ImageValidationRule>
  ): Promise<ImageValidationResult> {
    const buffer = Buffer.isBuffer(image) ? image : image.buffer;
    const name = Buffer.isBuffer(image) ? undefined : image.originalName;
    return ImageValidatorUtil.validateFullImage(buffer, name, rules);
  }

  /**
   * Extracts detailed metadata from an image Buffer
   */
  public async extractMetadata(
    buffer: Buffer,
    originalName?: string
  ): Promise<ImageMetadata> {
    const detectedFormat = ImageUtil.detectMagicBytesFormat(buffer) || ('PNG' as ImageFormat);
    const mimeType = ImageUtil.formatToMime(detectedFormat);
    const dimensions = ImageUtil.detectDimensions(buffer, detectedFormat);
    const colorAndAlpha = ImageUtil.detectColorSpaceAndAlpha(buffer, detectedFormat);
    const dpi = ImageUtil.detectDPI(buffer, detectedFormat);
    const exif = ImageUtil.extractExifBasic(buffer);
    const hash = ImageUtil.calculateImageHash(buffer);

    return {
      format: detectedFormat,
      mimeType,
      width: dimensions.width,
      height: dimensions.height,
      space: colorAndAlpha.space,
      channels: colorAndAlpha.channels,
      hasAlpha: colorAndAlpha.hasAlpha,
      dpi,
      density: dpi.x,
      sizeBytes: buffer.length,
      hash,
      exif,
    };
  }

  /**
   * Estimates RAM and buffer memory required to process an image
   */
  public estimateMemory(
    dimensions: ImageDimensions,
    channels = 4,
    hasAlpha = true
  ): ImageMemoryEstimate {
    return ImageUtil.estimateImageMemory(dimensions, channels, hasAlpha);
  }

  /**
   * Cleans up temporary image files if path or loaded image is provided
   */
  public async cleanup(loadedImage: LoadedImage | string): Promise<void> {
    if (!loadedImage) return;

    if (typeof loadedImage === 'string') {
      try {
        await fs.unlink(loadedImage);
      } catch {
        // Ignore deletion errors for missing files
      }
    }
  }
}
