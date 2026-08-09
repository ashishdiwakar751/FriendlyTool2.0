/**
 * PDF Foundation Types
 * Generic and extensible data structures for all PDF operations.
 */

export enum PDFOperation {
  MERGE = 'MERGE',
  SPLIT = 'SPLIT',
  COMPRESS = 'COMPRESS',
  ROTATE = 'ROTATE',
  WATERMARK = 'WATERMARK',
  EXTRACT_PAGES = 'EXTRACT_PAGES',
  DELETE_PAGES = 'DELETE_PAGES',
  PDF_TO_IMAGE = 'PDF_TO_IMAGE',
  IMAGE_TO_PDF = 'IMAGE_TO_PDF',
  PDF_TO_WORD = 'PDF_TO_WORD',
  WORD_TO_PDF = 'WORD_TO_PDF',
  OCR = 'OCR',
  READ_METADATA = 'READ_METADATA',
  VALIDATE = 'VALIDATE',
}

export enum PDFStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum PDFErrorCode {
  INVALID_FILE = 'INVALID_FILE',
  INVALID_MIME = 'INVALID_MIME',
  CORRUPTED_PDF = 'CORRUPTED_PDF',
  ENCRYPTED_PDF = 'ENCRYPTED_PDF',
  EXCEEDS_MAX_SIZE = 'EXCEEDS_MAX_SIZE',
  EXCEEDS_PAGE_LIMIT = 'EXCEEDS_PAGE_LIMIT',
  INVALID_PAGE_RANGE = 'INVALID_PAGE_RANGE',
  ENGINE_NOT_FOUND = 'ENGINE_NOT_FOUND',
  EXECUTION_FAILED = 'EXECUTION_FAILED',
  TIMEOUT = 'TIMEOUT',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface PDFDimensions {
  width: number;
  height: number;
  unit?: 'pt' | 'px' | 'in' | 'mm';
  formatName?: string;
}

export interface PDFPermissions {
  canPrint: boolean;
  canModify: boolean;
  canCopy: boolean;
  canAnnotate: boolean;
  canFillForms: boolean;
  canAccessibility: boolean;
  canAssemble: boolean;
  canPrintHighQuality: boolean;
}

export interface PDFEncryption {
  isEncrypted: boolean;
  algorithm?: string;
  keyLength?: number;
  hasUserPassword?: boolean;
  hasOwnerPassword?: boolean;
}

export interface PDFPage {
  pageNumber: number;
  dimensions: PDFDimensions;
  rotation: number;
  isEncrypted?: boolean;
}

export interface PDFMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
  pageCount: number;
  pageSize?: PDFDimensions;
  pdfVersion: string;
  isEncrypted: boolean;
  isLinearized?: boolean;
  permissions?: PDFPermissions;
  metadataRaw?: Record<string, unknown>;
}

export interface PDFDocument {
  id: string;
  filename: string;
  sizeInBytes: number;
  metadata: PDFMetadata;
  pages: PDFPage[];
  buffer?: Buffer;
  filePath?: string;
  loadedAt: Date;
}

export interface PDFExecutionOptions {
  operation: PDFOperation;
  inputFiles: (string | Buffer)[];
  outputPath?: string;
  engineName?: string;
  timeoutMs?: number;
  maxMemoryMb?: number;
  params?: Record<string, unknown>;
}

export interface PDFExecutionErrorDetails {
  code: PDFErrorCode;
  message: string;
  details?: unknown;
}

export interface PDFExecutionResult {
  success: boolean;
  status: PDFStatus;
  operation: PDFOperation;
  outputPath?: string;
  outputBuffer?: Buffer;
  metadata?: PDFMetadata;
  executionTimeMs: number;
  engineUsed?: string;
  error?: PDFExecutionErrorDetails;
}

export class PDFError extends Error {
  public readonly code: PDFErrorCode;
  public readonly details?: unknown;

  constructor(message: string, code: PDFErrorCode, details?: unknown) {
    super(message);
    this.name = 'PDFError';
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, PDFError.prototype);
  }
}
