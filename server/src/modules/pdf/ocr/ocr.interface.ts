/**
 * OCR Foundation Interfaces
 */

import {
  OCREngine,
  OCRExecutionOptions,
  OCRExecutionResult,
  OCRLanguage,
  OCRLine,
  OCRMetadata,
  OCRPage,
  OCRWord,
} from './ocr.types.js';

export interface IOCREngine {
  getName(): OCREngine;
  isAvailable(): Promise<boolean>;
  recognize(input: string | Buffer, options?: OCRExecutionOptions): Promise<OCRExecutionResult>;
}

export interface IOCRValidator {
  validateFile(input: string | Buffer): Promise<{ isValid: boolean; errors: string[]; fileSize: number }>;
  validateImageFormat(format: string): boolean;
  validatePdfFormat(input: string | Buffer): Promise<boolean>;
  validateLanguage(language: OCRLanguage | OCRLanguage[]): { isValid: boolean; normalized: string[]; errors: string[] };
  validateConfidenceThreshold(confidence: number): boolean;
  validateMetadata(metadata: OCRMetadata): { isValid: boolean; errors: string[] };
}

export interface IOCRExtractor {
  extractText(result: OCRExecutionResult): string;
  extractLines(result: OCRExecutionResult): OCRLine[];
  extractWords(result: OCRExecutionResult): OCRWord[];
  extractPages(result: OCRExecutionResult): OCRPage[];
}

export interface IOCRService {
  loadDocument(filePathOrBuffer: string | Buffer): Promise<{ fileSize: number; isPdf: boolean; isImage: boolean }>;
  prepareOCR(options: OCRExecutionOptions): Promise<OCRExecutionOptions>;
  validate(options: OCRExecutionOptions): Promise<{ isValid: boolean; errors: string[] }>;
  estimateMemory(fileSize: number, engine?: OCREngine): number;
  cleanup(filePath: string): Promise<void>;
}
