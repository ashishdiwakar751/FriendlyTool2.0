/**
 * OCR Foundation Types
 */

export type OCREngine =
  | 'TESSERACT'
  | 'GOOGLE_VISION'
  | 'AZURE_DOC_INTELLIGENCE'
  | 'AWS_TEXTRACT'
  | 'PADDLE_OCR'
  | 'EASY_OCR';

export type OCRLanguage =
  | 'en'
  | 'hi'
  | 'fr'
  | 'de'
  | 'es'
  | 'it'
  | 'ja'
  | 'zh'
  | 'ar'
  | 'ru'
  | 'multi'
  | string;

export type OCRStatus =
  | 'IDLE'
  | 'ANALYZING'
  | 'VALIDATING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED';

export interface OCRConfidence {
  overall: number;
  average: number;
  min: number;
  max: number;
}

export interface OCRRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  pageNumber?: number;
}

export interface OCRWord {
  text: string;
  confidence: number;
  bbox: OCRRegion;
  language?: string;
}

export interface OCRLine {
  text: string;
  confidence: number;
  bbox: OCRRegion;
  words?: OCRWord[];
}

export interface OCRPage {
  pageNumber: number;
  width: number;
  height: number;
  text: string;
  confidence: number;
  lines?: OCRLine[];
  words?: OCRWord[];
}

export interface OCRMetadata {
  engine: OCREngine;
  language: OCRLanguage | OCRLanguage[];
  totalPages: number;
  totalWords: number;
  averageConfidence: number;
  processDurationMs: number;
  createdDate?: Date;
}

export interface OCRExecutionOptions {
  engine?: OCREngine;
  language?: OCRLanguage | OCRLanguage[];
  inputPath?: string;
  inputBuffer?: Buffer;
  outputPath?: string;
  maxPages?: number;
  minConfidenceThreshold?: number;
  timeoutMs?: number;
}

export interface OCRExecutionResult {
  success: boolean;
  status: OCRStatus;
  pages: OCRPage[];
  fullText: string;
  metadata: OCRMetadata;
  error?: OCRError;
  executionTimeMs: number;
  memoryUsedBytes: number;
}

export interface OCRError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
