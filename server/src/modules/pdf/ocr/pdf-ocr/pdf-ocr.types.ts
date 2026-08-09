/**
 * PDF OCR Module - Types
 */

import { OCREngine, OCRLanguage, OCRLine, OCRRegion, OCRWord } from '../ocr.types.js';

export interface OCRParagraph {
  text: string;
  confidence: number;
  bbox: OCRRegion;
  lines?: OCRLine[];
}

export interface PdfOcrPageResult {
  pageNumber: number;
  width: number;
  height: number;
  isScannedOrImagePage: boolean;
  text: string;
  confidence: number;
  lines: OCRLine[];
  words: OCRWord[];
  paragraphs: OCRParagraph[];
}

export interface PdfOcrInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfOcrOptions {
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

export interface PdfOcrValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedEngine?: OCREngine;
  normalizedLanguages?: string[];
  pageCount?: number;
}

export interface PdfOcrResult {
  jobId: string;
  fileId: string;
  filename: string;
  fullText: string;
  confidenceScore: number;
  totalPagesProcessed: number;
  scannedPagesDetected: number;
  engineUsed: OCREngine;
  languageUsed: string[];
  pages: PdfOcrPageResult[];
  downloadUrl?: string;
  downloadToken?: string;
  textExportFileId?: string;
  processingTimeMs: number;
}
