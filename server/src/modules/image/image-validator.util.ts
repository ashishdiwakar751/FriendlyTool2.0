/**
 * Image Validator Utility
 */

import {
  IMAGE_ERROR_MESSAGES,
  IMAGE_VALIDATION_LIMITS,
  MIME_TYPE_TO_FORMAT_MAP,
  SUPPORTED_IMAGE_FORMATS,
} from './image.constants.js';
import {
  ImageDimensions,
  ImageFormat,
  ImageValidationRule,
  ImageValidationResult,
} from './image.types.js';
import { ImageUtil } from './image.util.js';

export class ImageValidatorUtil {
  /**
   * Validates file size against limits
   */
  public static validateImageSize(
    sizeBytes: number,
    maxSizeBytes = IMAGE_VALIDATION_LIMITS.MAX_SIZE_BYTES
  ): { isValid: boolean; error?: string } {
    if (sizeBytes <= 0) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.CORRUPTED_IMAGE };
    }
    if (sizeBytes > maxSizeBytes) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.EXCEEDS_MAX_SIZE };
    }
    return { isValid: true };
  }

  /**
   * Validates image dimensions against maximum allowable limits
   */
  public static validateImageDimensions(
    dimensions: ImageDimensions,
    maxWidth = IMAGE_VALIDATION_LIMITS.MAX_WIDTH,
    maxHeight = IMAGE_VALIDATION_LIMITS.MAX_HEIGHT
  ): { isValid: boolean; error?: string } {
    if (dimensions.width <= 0 || dimensions.height <= 0) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.CORRUPTED_IMAGE };
    }
    if (dimensions.width > maxWidth || dimensions.height > maxHeight) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.EXCEEDS_MAX_DIMENSIONS };
    }
    return { isValid: true };
  }

  /**
   * Validates buffer magic bytes against supported formats
   */
  public static validateMagicBytes(
    buffer: Buffer,
    expectedFormat?: ImageFormat
  ): { isValid: boolean; detectedFormat?: ImageFormat; error?: string } {
    if (!buffer || buffer.length === 0) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.CORRUPTED_IMAGE };
    }

    const detected = ImageUtil.detectMagicBytesFormat(buffer);
    if (!detected) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.INVALID_MAGIC_BYTES };
    }

    if (!SUPPORTED_IMAGE_FORMATS.includes(detected)) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.UNSUPPORTED_FORMAT };
    }

    if (expectedFormat && detected !== expectedFormat && !(expectedFormat === 'JPG' && detected === 'JPEG')) {
      return {
        isValid: false,
        detectedFormat: detected,
        error: `Format mismatch: expected ${expectedFormat}, detected ${detected}.`,
      };
    }

    return { isValid: true, detectedFormat: detected };
  }

  /**
   * Validates MIME type against supported image formats
   */
  public static validateMimeType(mimeType: string): { isValid: boolean; format?: ImageFormat; error?: string } {
    if (!mimeType || typeof mimeType !== 'string') {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.INVALID_MIME };
    }

    const format = MIME_TYPE_TO_FORMAT_MAP[mimeType.toLowerCase()];
    if (!format) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.UNSUPPORTED_FORMAT };
    }

    return { isValid: true, format };
  }

  /**
   * Validates image integrity and structure
   */
  public static validateImageIntegrity(
    buffer: Buffer,
    format: ImageFormat
  ): { isValid: boolean; error?: string } {
    if (!buffer || buffer.length < 8) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.CORRUPTED_IMAGE };
    }

    const magicRes = this.validateMagicBytes(buffer, format);
    if (!magicRes.isValid) {
      return { isValid: false, error: magicRes.error };
    }

    const dimensions = ImageUtil.detectDimensions(buffer, format);
    if (dimensions.width <= 0 || dimensions.height <= 0) {
      return { isValid: false, error: IMAGE_ERROR_MESSAGES.CORRUPTED_IMAGE };
    }

    return { isValid: true };
  }

  /**
   * Full validation check covering all rules
   */
  public static validateFullImage(
    buffer: Buffer,
    originalName?: string,
    customRules?: Partial<ImageValidationRule>
  ): ImageValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const sizeLimit = customRules?.maxSizeBytes ?? IMAGE_VALIDATION_LIMITS.MAX_SIZE_BYTES;
    const widthLimit = customRules?.maxWidth ?? IMAGE_VALIDATION_LIMITS.MAX_WIDTH;
    const heightLimit = customRules?.maxHeight ?? IMAGE_VALIDATION_LIMITS.MAX_HEIGHT;

    // Size validation
    const sizeRes = this.validateImageSize(buffer.length, sizeLimit);
    if (!sizeRes.isValid && sizeRes.error) {
      errors.push(sizeRes.error);
    }

    // Magic Bytes & Format detection validation
    const magicRes = this.validateMagicBytes(buffer);
    if (!magicRes.isValid && magicRes.error) {
      errors.push(magicRes.error);
    }

    const detectedFormat = magicRes.detectedFormat;

    if (detectedFormat) {
      // Allowed formats check
      if (
        customRules?.allowedFormats &&
        customRules.allowedFormats.length > 0 &&
        !customRules.allowedFormats.includes(detectedFormat)
      ) {
        errors.push(`Format ${detectedFormat} is not in allowed formats list.`);
      }

      // Dimensions validation
      const dimensions = ImageUtil.detectDimensions(buffer, detectedFormat);
      const dimRes = this.validateImageDimensions(dimensions, widthLimit, heightLimit);
      if (!dimRes.isValid && dimRes.error) {
        errors.push(dimRes.error);
      }

      // Integrity check
      const integrityRes = this.validateImageIntegrity(buffer, detectedFormat);
      if (!integrityRes.isValid && integrityRes.error) {
        errors.push(integrityRes.error);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
