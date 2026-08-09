/**
 * Searchable PDF Module - Type Definitions
 * Phase 6.17.4 - Searchable PDF
 */

import { OCREngine, OCRLanguage, OCRWord, OCRLine } from '../ocr.types.js';

export interface SearchablePdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface SearchablePdfOptions {
  engine?: OCREngine | string;
  language?: OCRLanguage | OCRLanguage[] | string;
  minConfidenceThreshold?: number;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface SearchablePdfValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedEngine?: OCREngine;
  normalizedLanguages?: string[];
  pageCount?: number;
  imageCount?: number;
  isPdfInput?: boolean;
}

export interface SearchablePdfMetadata {
  filename: string;
  sizeInBytes: number;
  pageCount: number;
  mimeType: string;
  isEncrypted?: boolean;
}

export interface SearchablePdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  metadata: SearchablePdfMetadata;
  pagesProcessed: number;
  confidenceScore: number;
  language: string[];
  engineUsed: OCREngine;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
