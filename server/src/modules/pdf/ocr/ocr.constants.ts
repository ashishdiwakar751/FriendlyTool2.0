/**
 * OCR Foundation Constants
 */

import { OCREngine, OCRLanguage } from './ocr.types.js';

export const SUPPORTED_IMAGE_FORMATS: readonly string[] = [
  'png',
  'jpeg',
  'jpg',
  'webp',
  'tiff',
  'tif',
  'bmp',
];

export const SUPPORTED_PDF_FORMATS: readonly string[] = ['pdf'];

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const MAX_PAGES_LIMIT = 500;

export const CONFIDENCE_THRESHOLDS = {
  MIN: 0,
  DEFAULT: 60,
  HIGH: 85,
  MAX: 100,
} as const;

export const DEFAULT_OCR_LANGUAGE: OCRLanguage = 'en';

export const DEFAULT_OCR_ENGINE: OCREngine = 'TESSERACT';

export const OCR_TIMEOUTS = {
  DEFAULT_MS: 60000, // 60 seconds
  MAX_MS: 300000,    // 5 minutes
} as const;

export const SUPPORTED_OCR_ENGINES: readonly OCREngine[] = [
  'TESSERACT',
  'GOOGLE_VISION',
  'AZURE_DOC_INTELLIGENCE',
  'AWS_TEXTRACT',
  'PADDLE_OCR',
  'EASY_OCR',
];

export const SUPPORTED_OCR_LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  it: 'Italian',
  ja: 'Japanese',
  zh: 'Chinese',
  ar: 'Arabic',
  ru: 'Russian',
  multi: 'Multi-language',
};

export const OCR_ERROR_MESSAGES = {
  FILE_REQUIRED: 'File path or buffer is required.',
  FILE_NOT_FOUND: 'Specified file does not exist.',
  FILE_TOO_LARGE: `File size exceeds the maximum limit of ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB.`,
  UNSUPPORTED_FORMAT: 'Unsupported file format for OCR operation.',
  INVALID_ENGINE: 'Invalid or unregistered OCR engine specified.',
  INVALID_LANGUAGE: 'Unsupported OCR language specified.',
  INVALID_CONFIDENCE: 'Confidence threshold must be between 0 and 100.',
  EXCEEDED_MAX_PAGES: `Document exceeds maximum allowed page count of ${MAX_PAGES_LIMIT}.`,
  TIMEOUT_EXCEEDED: 'OCR operation timed out.',
  ENGINE_NOT_AVAILABLE: 'Selected OCR engine is currently not available.',
  VALIDATION_FAILED: 'OCR input validation failed.',
  UNKNOWN_ERROR: 'An unknown error occurred during OCR processing.',
} as const;
