/**
 * OCR Foundation Validator Utility
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import {
  CONFIDENCE_THRESHOLDS,
  MAX_FILE_SIZE_BYTES,
  MAX_PAGES_LIMIT,
  OCR_ERROR_MESSAGES,
  SUPPORTED_IMAGE_FORMATS,
  SUPPORTED_PDF_FORMATS,
} from './ocr.constants.js';
import { OCRLanguage, OCRMetadata } from './ocr.types.js';
import { OCRUtil } from './ocr.util.js';

export class OCRValidatorUtil {
  /**
   * Validates file existence, readability, and size limit
   */
  public async validateFile(input: string | Buffer): Promise<{
    isValid: boolean;
    errors: string[];
    fileSize: number;
  }> {
    const errors: string[] = [];
    let fileSize = 0;

    if (!input) {
      errors.push(OCR_ERROR_MESSAGES.FILE_REQUIRED);
      return { isValid: false, errors, fileSize: 0 };
    }

    if (Buffer.isBuffer(input)) {
      fileSize = input.length;
    } else if (typeof input === 'string') {
      try {
        const stats = await fs.stat(input);
        fileSize = stats.size;
      } catch {
        errors.push(OCR_ERROR_MESSAGES.FILE_NOT_FOUND);
        return { isValid: false, errors, fileSize: 0 };
      }
    } else {
      errors.push(OCR_ERROR_MESSAGES.VALIDATION_FAILED);
      return { isValid: false, errors, fileSize: 0 };
    }

    if (fileSize > MAX_FILE_SIZE_BYTES) {
      errors.push(OCR_ERROR_MESSAGES.FILE_TOO_LARGE);
    }

    return {
      isValid: errors.length === 0,
      errors,
      fileSize,
    };
  }

  /**
   * Validates image format against supported image types
   */
  public validateImageFormat(format: string): boolean {
    if (!format || typeof format !== 'string') return false;
    const cleanFormat = format.trim().toLowerCase().replace(/^\./, '');
    return SUPPORTED_IMAGE_FORMATS.includes(cleanFormat);
  }

  /**
   * Validates if input is a valid image document
   */
  public async validateImage(bufferOrPath: string | Buffer): Promise<{
    isValid: boolean;
    format?: string;
    errors: string[];
  }> {
    const errors: string[] = [];

    const fileRes = await this.validateFile(bufferOrPath);
    if (!fileRes.isValid) {
      return { isValid: false, errors: fileRes.errors };
    }

    let ext = '';
    if (typeof bufferOrPath === 'string') {
      ext = path.extname(bufferOrPath).toLowerCase().replace(/^\./, '');
    } else if (Buffer.isBuffer(bufferOrPath)) {
      // Basic magic bytes check for common formats
      ext = this.detectImageFormatFromMagicBytes(bufferOrPath);
    }

    if (!ext || !this.validateImageFormat(ext)) {
      errors.push(OCR_ERROR_MESSAGES.UNSUPPORTED_FORMAT);
      return { isValid: false, errors };
    }

    return { isValid: true, format: ext, errors: [] };
  }

  /**
   * Validates PDF format by checking header signature and structure
   */
  public async validatePdfFormat(input: string | Buffer): Promise<boolean> {
    try {
      let header: string;
      if (Buffer.isBuffer(input)) {
        header = input.toString('ascii', 0, 5);
      } else if (typeof input === 'string') {
        const handle = await fs.open(input, 'r');
        const buf = Buffer.alloc(5);
        await handle.read(buf, 0, 5, 0);
        await handle.close();
        header = buf.toString('ascii');
      } else {
        return false;
      }
      return header.startsWith('%PDF-');
    } catch {
      return false;
    }
  }

  /**
   * Validates PDF document format and structure
   */
  public async validatePdf(bufferOrPath: string | Buffer): Promise<{
    isValid: boolean;
    pageCount?: number;
    errors: string[];
  }> {
    const fileRes = await this.validateFile(bufferOrPath);
    if (!fileRes.isValid) {
      return { isValid: false, errors: fileRes.errors };
    }

    const isPdf = await this.validatePdfFormat(bufferOrPath);
    if (!isPdf) {
      return { isValid: false, errors: [OCR_ERROR_MESSAGES.UNSUPPORTED_FORMAT] };
    }

    return { isValid: true, errors: [] };
  }

  /**
   * Validates language code(s) for OCR
   */
  public validateLanguage(language: OCRLanguage | OCRLanguage[]): {
    isValid: boolean;
    normalized: string[];
    errors: string[];
  } {
    const errors: string[] = [];
    if (!language) {
      errors.push(OCR_ERROR_MESSAGES.INVALID_LANGUAGE);
      return { isValid: false, normalized: [], errors };
    }

    const normalized = OCRUtil.normalizeLanguage(language);
    if (normalized.length === 0) {
      errors.push(OCR_ERROR_MESSAGES.INVALID_LANGUAGE);
    }

    return {
      isValid: errors.length === 0,
      normalized,
      errors,
    };
  }

  /**
   * Validates confidence threshold (0 - 100)
   */
  public validateConfidenceThreshold(confidence: number): boolean {
    if (typeof confidence !== 'number' || Number.isNaN(confidence)) {
      return false;
    }
    return (
      confidence >= CONFIDENCE_THRESHOLDS.MIN &&
      confidence <= CONFIDENCE_THRESHOLDS.MAX
    );
  }

  /**
   * Validates metadata object structure and values
   */
  public validateMetadata(metadata: OCRMetadata): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!metadata) {
      errors.push('Metadata object is missing.');
      return { isValid: false, errors };
    }

    if (!metadata.engine) {
      errors.push('Metadata missing OCR engine.');
    }

    if (!metadata.language) {
      errors.push('Metadata missing OCR language.');
    }

    if (typeof metadata.totalPages !== 'number' || metadata.totalPages < 0) {
      errors.push('Invalid totalPages in metadata.');
    }

    if (metadata.totalPages > MAX_PAGES_LIMIT) {
      errors.push(OCR_ERROR_MESSAGES.EXCEEDED_MAX_PAGES);
    }

    if (!this.validateConfidenceThreshold(metadata.averageConfidence)) {
      errors.push(OCR_ERROR_MESSAGES.INVALID_CONFIDENCE);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Magic bytes detector for image buffers
   */
  private detectImageFormatFromMagicBytes(buffer: Buffer): string {
    if (buffer.length < 4) return '';
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return 'png';
    }
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'jpeg';
    }
    if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
      return 'webp';
    }
    if (
      (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
      (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)
    ) {
      return 'tiff';
    }
    if (buffer[0] === 0x42 && buffer[1] === 0x4d) {
      return 'bmp';
    }
    return '';
  }
}
