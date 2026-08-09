/**
 * Global OCR Pipeline - Types & Interfaces
 * Centralized OCR orchestration types supporting PDF, Images, Video Frames,
 * Camera Captures, and Scanned Documents with provider-independent architecture.
 * Phase 8.3 — OCR Pipeline
 */

export type OCRSource =
  | 'pdf'
  | 'image'
  | 'video_frame'
  | 'camera_capture'
  | 'scanned_document'
  | (string & {});

export type OCRProvider =
  | 'tesseract'
  | 'google_vision'
  | 'azure_doc_intelligence'
  | 'aws_textract'
  | 'paddle_ocr'
  | 'easy_ocr'
  | (string & {});

export type OCRJobStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'retrying';

export interface OCRBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  pageNumber?: number;
  normalized?: boolean;
}

export interface OCRWord {
  text: string;
  confidence: number;
  bbox: OCRBoundingBox;
  language?: string;
}

export interface OCRLine {
  text: string;
  confidence: number;
  bbox: OCRBoundingBox;
  words?: OCRWord[];
}

export interface OCRParagraph {
  text: string;
  confidence: number;
  bbox: OCRBoundingBox;
  lines?: OCRLine[];
}

export interface OCRTableCell {
  rowIndex: number;
  colIndex: number;
  text: string;
  confidence: number;
  bbox?: OCRBoundingBox;
}

export interface OCRTableAbstraction {
  rows: number;
  cols: number;
  cells: OCRTableCell[];
  bbox?: OCRBoundingBox;
}

export interface OCRHandwritingAbstraction {
  detected: boolean;
  confidence: number;
  text?: string;
  bbox?: OCRBoundingBox;
}

export interface OCRLayoutBlock {
  type: 'header' | 'footer' | 'paragraph' | 'table' | 'list' | 'image' | 'heading' | 'other';
  bbox: OCRBoundingBox;
  text?: string;
  readingOrder?: number;
}

export interface OCRLayoutAnalysis {
  blocks: OCRLayoutBlock[];
  columnCount?: number;
  hasHeader?: boolean;
  hasFooter?: boolean;
}

export interface OCRPage {
  pageNumber: number;
  width: number;
  height: number;
  text: string;
  confidence: number;
  lines?: OCRLine[];
  words?: OCRWord[];
  paragraphs?: OCRParagraph[];
  tables?: OCRTableAbstraction[];
  handwriting?: OCRHandwritingAbstraction[];
  layout?: OCRLayoutAnalysis;
}

export interface OCRConfidenceMetrics {
  overall: number;
  average: number;
  min: number;
  max: number;
}

export interface OCRMetadata {
  provider: OCRProvider;
  source: OCRSource;
  languages: string | string[];
  totalPages: number;
  totalImages: number;
  totalWords: number;
  averageConfidence: number;
  processDurationMs: number;
  scannedPagesDetected?: number;
  preserveMetadata?: boolean;
  customOptions?: Record<string, unknown>;
}

export interface OCRInputFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size?: number;
}

export interface OCRExecutionOptions {
  source?: OCRSource;
  provider?: OCRProvider;
  fallbackProviders?: OCRProvider[];
  language?: string | string[];
  autoLanguageDetect?: boolean;
  parallel?: boolean;
  batchSize?: number;
  timeoutMs?: number;
  maxRetries?: number;
  detectTables?: boolean;
  detectHandwriting?: boolean;
  layoutAnalysis?: boolean;
  minConfidenceThreshold?: number;
  customFilename?: string;
  exportFormat?: 'txt' | 'json' | 'all';
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface OCRPipelineResult {
  jobId: string;
  fileId: string;
  filename: string;
  detectedText: string;
  language: string | string[];
  confidence: number;
  pages: OCRPage[];
  boundingBoxes: OCRLine[];
  processingTimeMs: number;
  provider: OCRProvider;
  metadata: OCRMetadata;
  downloadUrl: string;
  downloadToken: string;
  textExportFileId?: string;
  jsonExportFileId?: string;
}

export interface OCRValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedProvider?: OCRProvider;
  normalizedLanguages?: string[];
  sourceDetected?: OCRSource;
  pageCount?: number;
  imageCount?: number;
  totalSizeBytes?: number;
}

// Database Entity Types for MongoDB
export interface OCRJobRecord {
  id?: string;
  jobId: string;
  userId?: string;
  source: OCRSource;
  provider: OCRProvider;
  status: OCRJobStatus;
  progress: number;
  totalItems: number;
  processedItems: number;
  confidenceScore: number;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  options?: Record<string, unknown>;
  createdAt?: Date;
}

export interface OCRUsageRecord {
  id?: string;
  provider: OCRProvider;
  source: OCRSource;
  pageCount: number;
  imageCount: number;
  durationMs: number;
  status: 'completed' | 'failed';
  userId?: string;
  error?: string;
  createdAt?: Date;
}

export interface OCRProcessingHistoryRecord {
  id?: string;
  userId?: string;
  toolName: string;
  source: OCRSource;
  provider: OCRProvider;
  status: 'completed' | 'failed' | 'processing';
  processingTimeMs: number;
  confidenceScore: number;
  outputSummary?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  createdAt?: Date;
}
