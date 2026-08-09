/**
 * Image OCR Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type ImageOcrFormat =
  | 'PNG'
  | 'JPG'
  | 'JPEG'
  | 'WEBP'
  | 'BMP'
  | 'TIFF'
  | 'GIF'
  | 'AVIF';

export type ImageOcrEngine =
  | 'TESSERACT'
  | 'GOOGLE_VISION'
  | 'AZURE_DOC_INTELLIGENCE'
  | 'AWS_TEXTRACT'
  | 'PADDLE_OCR'
  | 'EASY_OCR';

export type ImageOcrLanguageMode = 'auto' | 'single' | 'multi';

export interface ImageOcrInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface ImageOcrBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  pageNumber?: number;
}

export interface ImageOcrWord {
  text: string;
  confidence: number;
  bbox: ImageOcrBoundingBox;
  language?: string;
}

export interface ImageOcrLine {
  text: string;
  confidence: number;
  bbox: ImageOcrBoundingBox;
  words?: ImageOcrWord[];
}

export interface ImageOcrParagraph {
  text: string;
  confidence: number;
  bbox: ImageOcrBoundingBox;
  lines?: ImageOcrLine[];
}

export interface ImageOcrTableCell {
  rowIndex: number;
  colIndex: number;
  rowSpan?: number;
  colSpan?: number;
  text: string;
  confidence: number;
  bbox?: ImageOcrBoundingBox;
}

export interface ImageOcrTable {
  rows: number;
  cols: number;
  cells: ImageOcrTableCell[];
  bbox?: ImageOcrBoundingBox;
}

export interface ImageOcrHandwriting {
  detected: boolean;
  confidence: number;
  textSegments?: string[];
}

export interface SingleImageOcrResult {
  imageIndex: number;
  filename: string;
  format: ImageFormat;
  dimensions: ImageDimensions;
  text: string;
  confidence: number;
  detectedLanguage: string | string[];
  words: ImageOcrWord[];
  lines: ImageOcrLine[];
  paragraphs: ImageOcrParagraph[];
  tables?: ImageOcrTable[];
  handwriting?: ImageOcrHandwriting;
  metadata: ImageMetadata;
}

export interface ImageOcrOptions {
  engine?: ImageOcrEngine | string;
  language?: string | string[];
  exportFormat?: 'txt' | 'json' | 'all' | string;
  detectTables?: boolean | string;
  detectHandwriting?: boolean | string;
  minConfidenceThreshold?: number | string;
  preserveMetadata?: boolean | string;
  customFilename?: string;

  // Context metadata
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface ImageOcrValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  normalizedEngine?: ImageOcrEngine;
  normalizedLanguages?: string[];
  totalImagesCount?: number;
}

export interface ImageOcrResult {
  jobId: string;
  fileId: string;
  filename: string;
  extractedText: string;
  detectedLanguage: string | string[];
  confidence: number;
  imagesProcessed: number;
  engineUsed: ImageOcrEngine;
  boundingBoxes: ImageOcrLine[];
  images: SingleImageOcrResult[];
  metadata: Record<string, any>;
  downloadUrl: string;
  downloadToken: string;
  textExportFileId: string;
  jsonExportFileId?: string;
  processingTimeMs: number;
}

export interface IImageOcrEngineAdapter {
  readonly engine: ImageOcrEngine;
  isAvailable(): Promise<boolean>;
  recognize(
    buffer: Buffer,
    options?: {
      languages?: string[];
      detectTables?: boolean;
      detectHandwriting?: boolean;
      minConfidence?: number;
    }
  ): Promise<{
    text: string;
    confidence: number;
    detectedLanguage: string | string[];
    lines: ImageOcrLine[];
    words: ImageOcrWord[];
    paragraphs: ImageOcrParagraph[];
    tables?: ImageOcrTable[];
    handwriting?: ImageOcrHandwriting;
  }>;
}
