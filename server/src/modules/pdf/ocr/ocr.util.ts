/**
 * OCR Foundation Utility Helpers
 */

import crypto from 'node:crypto';
import path from 'node:path';
import {
  CONFIDENCE_THRESHOLDS,
  DEFAULT_OCR_LANGUAGE,
  SUPPORTED_OCR_LANGUAGES,
} from './ocr.constants.js';
import { OCREngine, OCRLanguage, OCRRegion } from './ocr.types.js';

export class OCRUtil {
  /**
   * Normalizes language input into standard array of language codes
   */
  public static normalizeLanguage(lang?: OCRLanguage | OCRLanguage[]): string[] {
    if (!lang) {
      return [DEFAULT_OCR_LANGUAGE];
    }

    const rawLangs = Array.isArray(lang) ? lang : [lang];
    const normalized: string[] = [];

    for (const item of rawLangs) {
      if (typeof item !== 'string') continue;
      const clean = item.trim().toLowerCase();
      if (clean in SUPPORTED_OCR_LANGUAGES) {
        normalized.push(clean);
      } else {
        // Find matching by name or fallback to lowercase string
        const entry = Object.entries(SUPPORTED_OCR_LANGUAGES).find(
          ([code, name]) => name.toLowerCase() === clean || code === clean
        );
        normalized.push(entry ? entry[0] : clean);
      }
    }

    return normalized.length > 0 ? Array.from(new Set(normalized)) : [DEFAULT_OCR_LANGUAGE];
  }

  /**
   * Calculates aggregated confidence metrics (average, min, max)
   */
  public static calculateConfidence(confidences: number[]): {
    overall: number;
    average: number;
    min: number;
    max: number;
  } {
    if (!confidences || confidences.length === 0) {
      return {
        overall: 0,
        average: 0,
        min: 0,
        max: 0,
      };
    }

    const validConfs = confidences.map((c) =>
      Math.max(
        CONFIDENCE_THRESHOLDS.MIN,
        Math.min(CONFIDENCE_THRESHOLDS.MAX, Number.isNaN(c) ? 0 : c)
      )
    );

    const sum = validConfs.reduce((acc, curr) => acc + curr, 0);
    const min = Math.min(...validConfs);
    const max = Math.max(...validConfs);
    const average = Math.round((sum / validConfs.length) * 100) / 100;

    return {
      overall: average,
      average,
      min,
      max,
    };
  }

  /**
   * Merges multiple bounding boxes into a single bounding box bounding all of them
   */
  public static calculateBoundingBox(boxes: Array<{ bbox: OCRRegion }>): OCRRegion {
    if (!boxes || boxes.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let pageNumber: number | undefined;

    for (const item of boxes) {
      const { x, y, width, height, pageNumber: pNum } = item.bbox;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + width);
      maxY = Math.max(maxY, y + height);
      if (pNum !== undefined && pageNumber === undefined) {
        pageNumber = pNum;
      }
    }

    return {
      x: minX === Infinity ? 0 : minX,
      y: minY === Infinity ? 0 : minY,
      width: maxX === -Infinity ? 0 : Math.max(0, maxX - minX),
      height: maxY === -Infinity ? 0 : Math.max(0, maxY - minY),
      ...(pageNumber !== undefined && { pageNumber }),
    };
  }

  /**
   * Normalizes bounding box coordinates relative to standard dimensions (0 to 1 scale)
   */
  public static normalizeCoordinates(
    bbox: OCRRegion,
    pageWidth: number,
    pageHeight: number
  ): OCRRegion {
    if (pageWidth <= 0 || pageHeight <= 0) {
      return { ...bbox };
    }

    return {
      x: Math.round((bbox.x / pageWidth) * 10000) / 10000,
      y: Math.round((bbox.y / pageHeight) * 10000) / 10000,
      width: Math.round((bbox.width / pageWidth) * 10000) / 10000,
      height: Math.round((bbox.height / pageHeight) * 10000) / 10000,
      ...(bbox.pageNumber !== undefined && { pageNumber: bbox.pageNumber }),
    };
  }

  /**
   * Estimates memory consumption in bytes for an OCR job based on file size and engine
   */
  public static estimateMemoryUsage(fileSize: number, engine?: OCREngine): number {
    const baseMemory = 50 * 1024 * 1024; // 50MB base overhead
    const multiplierMap: Record<OCREngine, number> = {
      TESSERACT: 3.5,
      GOOGLE_VISION: 1.5,
      AZURE_DOC_INTELLIGENCE: 1.5,
      AWS_TEXTRACT: 1.5,
      PADDLE_OCR: 4.0,
      EASY_OCR: 4.5,
    };

    const multiplier = engine ? multiplierMap[engine] ?? 3.0 : 3.0;
    return Math.round(baseMemory + fileSize * multiplier);
  }

  /**
   * Generates a safe filename for output or temporary files
   */
  public static generateSafeFilename(
    originalName: string,
    prefix: string = 'ocr_',
    extension?: string
  ): string {
    const base = path.basename(originalName, path.extname(originalName));
    const cleanBase = base.replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = extension
      ? extension.startsWith('.')
        ? extension
        : `.${extension}`
      : path.extname(originalName) || '.txt';
    const uuidSuffix = OCRUtil.generateUUID().substring(0, 8);
    return `${prefix}${cleanBase}_${uuidSuffix}${ext}`;
  }

  /**
   * Generates a unique UUID v4 string
   */
  public static generateUUID(): string {
    return crypto.randomUUID();
  }
}
