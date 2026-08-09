/**
 * Image OCR Module - Types
 */

import { OCREngine, OCRLanguage, OCRLine, OCRRegion, OCRWord } from '../ocr.types.js';

export interface ImageOcrParagraph {
  text: string;
  confidence: number;
  bbox: OCRRegion;
  lines?: OCRLine[];
}

export interface SingleImageOcrResult {
  imageIndex: number;
  filename: string;
  format: string;
  width: number;
  height: number;
  text: string;
  confidence: number;
  lines: OCRLine[];
  words: OCRWord[];
  paragraphs: ImageOcrParagraph[];
}

export interface ImageOcrInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface ImageOcrOptions {
  engine?: OCREngine | string;
  language?: OCRLanguage | OCRLanguage[] | string;
  minConfidenceThreshold?: number;
  exportTextFile?: boolean;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface ImageOcrValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedEngine?: OCREngine;
  normalizedLanguages?: string[];
  totalImagesCount?: number;
}

export interface ImageOcrResult {
  jobId: string;
  fileId: string;
  filename: string;
  fullText: string;
  confidenceScore: number;
  imagesProcessed: number;
  engineUsed: OCREngine;
  languageUsed: string[];
  images: SingleImageOcrResult[];
  downloadUrl?: string;
  downloadToken?: string;
  textExportFileId?: string;
  processingTimeMs: number;
}
