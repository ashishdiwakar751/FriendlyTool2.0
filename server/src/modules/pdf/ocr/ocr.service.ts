/**
 * OCR Service Foundation - Reusable Generic Foundation Service
 */

import fs from 'node:fs/promises';
import {
  DEFAULT_OCR_ENGINE,
  DEFAULT_OCR_LANGUAGE,
  OCR_TIMEOUTS,
} from './ocr.constants.js';
import { IOCRService } from './ocr.interface.js';
import { OCREngine, OCRExecutionOptions } from './ocr.types.js';
import { OCRUtil } from './ocr.util.js';
import { OCRValidatorUtil } from './ocr-validator.util.js';

export class OCRService implements IOCRService {
  private validator: OCRValidatorUtil;

  constructor(validator?: OCRValidatorUtil) {
    this.validator = validator ?? new OCRValidatorUtil();
  }

  /**
   * Loads document header/metadata to determine file size, PDF format, or image format
   */
  public async loadDocument(
    filePathOrBuffer: string | Buffer
  ): Promise<{ fileSize: number; isPdf: boolean; isImage: boolean }> {
    const fileRes = await this.validator.validateFile(filePathOrBuffer);
    if (!fileRes.isValid) {
      throw new Error(fileRes.errors.join('; '));
    }

    const isPdf = await this.validator.validatePdfFormat(filePathOrBuffer);
    let isImage = false;

    if (!isPdf) {
      const imageRes = await this.validator.validateImage(filePathOrBuffer);
      isImage = imageRes.isValid;
    }

    return {
      fileSize: fileRes.fileSize,
      isPdf,
      isImage,
    };
  }

  /**
   * Prepares execution options prior to running OCR (normalizing defaults, languages, timeouts)
   */
  public async prepareOCR(options: OCRExecutionOptions): Promise<OCRExecutionOptions> {
    const engine = options.engine ?? DEFAULT_OCR_ENGINE;
    const normalizedLangs = OCRUtil.normalizeLanguage(options.language ?? DEFAULT_OCR_LANGUAGE);
    const timeoutMs = options.timeoutMs ?? OCR_TIMEOUTS.DEFAULT_MS;

    return {
      ...options,
      engine,
      language: normalizedLangs,
      timeoutMs,
      minConfidenceThreshold: options.minConfidenceThreshold ?? 60,
    };
  }

  /**
   * Validates execution options prior to OCR processing
   */
  public async validate(
    options: OCRExecutionOptions
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    if (!options.inputPath && !options.inputBuffer) {
      errors.push('Either inputPath or inputBuffer must be provided.');
    }

    if (options.inputPath || options.inputBuffer) {
      const fileRes = await this.validator.validateFile(
        (options.inputPath || options.inputBuffer)!
      );
      if (!fileRes.isValid) {
        errors.push(...fileRes.errors);
      }
    }

    if (options.language) {
      const langRes = this.validator.validateLanguage(options.language);
      if (!langRes.isValid) {
        errors.push(...langRes.errors);
      }
    }

    if (options.minConfidenceThreshold !== undefined) {
      if (!this.validator.validateConfidenceThreshold(options.minConfidenceThreshold)) {
        errors.push('Invalid minConfidenceThreshold value (must be 0 - 100).');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Estimates memory consumption in bytes for an OCR job
   */
  public estimateMemory(fileSize: number, engine?: OCREngine): number {
    return OCRUtil.estimateMemoryUsage(fileSize, engine);
  }

  /**
   * Safely cleans up temporary files created during OCR operations
   */
  public async cleanup(filePath: string): Promise<void> {
    if (!filePath) return;
    try {
      await fs.unlink(filePath);
    } catch {
      // Ignore if file does not exist or deletion fails
    }
  }
}
