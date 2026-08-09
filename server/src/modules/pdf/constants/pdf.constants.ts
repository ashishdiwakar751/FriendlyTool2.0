/**
 * PDF Foundation Constants
 * Standard constants, limits, MIME types, presets, and error messages.
 */

import { PDFErrorCode } from '../types/pdf.types.js';

export const PDF_MIME_TYPE = 'application/pdf' as const;
export const PDF_MAGIC_NUMBER = '%PDF' as const;
export const PDF_MAGIC_BYTES = Buffer.from([0x25, 0x50, 0x44, 0x46]);

export const MAX_PDF_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const DEFAULT_PDF_TIMEOUT_MS = 30000; // 30 seconds
export const DEFAULT_AVG_PAGE_SIZE_KB = 150; // 150 KB per page

export const PDF_PAGE_LIMITS = {
  MIN_PAGES: 1,
  MAX_PAGES: 10000,
} as const;

export enum CompressionPreset {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  EXTREME = 'EXTREME',
  SCREEN = 'SCREEN',
  EBOOK = 'EBOOK',
  PRINTER = 'PRINTER',
  PREPRESS = 'PREPRESS',
}

export const PDF_ERROR_MESSAGES: Record<PDFErrorCode, string> = {
  [PDFErrorCode.INVALID_FILE]: 'The provided file is invalid or unreadable.',
  [PDFErrorCode.INVALID_MIME]: 'Invalid file type. File must be application/pdf.',
  [PDFErrorCode.CORRUPTED_PDF]: 'The PDF file header or structural content is corrupted.',
  [PDFErrorCode.ENCRYPTED_PDF]: 'The PDF is password protected or encrypted and cannot be processed directly.',
  [PDFErrorCode.EXCEEDS_MAX_SIZE]: `File size exceeds the maximum allowed limit of ${MAX_PDF_SIZE_BYTES / (1024 * 1024)} MB.`,
  [PDFErrorCode.EXCEEDS_PAGE_LIMIT]: `PDF page count exceeds the maximum limit of ${PDF_PAGE_LIMITS.MAX_PAGES} pages.`,
  [PDFErrorCode.INVALID_PAGE_RANGE]: 'The requested page range is invalid or out of document bounds.',
  [PDFErrorCode.ENGINE_NOT_FOUND]: 'No suitable PDF engine found for the requested operation.',
  [PDFErrorCode.EXECUTION_FAILED]: 'PDF execution failed during processing.',
  [PDFErrorCode.TIMEOUT]: 'PDF processing operation timed out.',
  [PDFErrorCode.UNKNOWN_ERROR]: 'An unexpected PDF processing error occurred.',
} as const;
