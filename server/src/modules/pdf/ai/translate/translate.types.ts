/**
 * AI PDF Translator Module - Types
 * Types and interface data contracts for AI translation operations.
 * Phase 6.18.3 - AI PDF Translator
 */

import { AIProvider, AITokenUsage } from '../ai.types.js';

export interface TranslateInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface TranslateOptions {
  provider?: AIProvider;
  model?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
  content?: string;
  pages?: number[] | string;
  ranges?: string;
  preserveFormatting?: boolean;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface TranslateValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
  detectedSourceLanguage?: string;
}

export interface TranslateResult {
  jobId: string;
  fileId: string;
  filename: string;
  translatedText: string;
  sourceLanguage: string;
  detectedLanguage: string;
  targetLanguage: string;
  provider: AIProvider;
  model: string;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  downloadUrl: string;
  downloadUrls: {
    txt: string;
    md: string;
    pdf: string;
  };
  downloadToken: string;
  chunksProcessed: number;
  pageCount: number;
  pagesTranslated: number[];
}
