/**
 * PDF Redaction Tool - Types & Interfaces
 */

export type RedactionType = 'text' | 'image' | 'area' | 'page' | 'metadata';

export type DetectionMode =
  | 'manual'
  | 'text'
  | 'regex'
  | 'preset'
  | 'page'
  | 'metadata'
  | 'area';

export type RegexPreset =
  | 'email'
  | 'phone'
  | 'phone-number'
  | 'credit-card'
  | 'aadhaar'
  | 'aadhaar-number'
  | 'pan'
  | 'pan-number'
  | 'passport'
  | 'passport-number'
  | 'iban'
  | 'bank-account'
  | 'custom';

export interface RedactionCoordinate {
  page: number; // 1-indexed page number
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RedactPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface RedactPdfOptions {
  mode?: DetectionMode;
  type?: RedactionType;
  coordinates?: RedactionCoordinate[] | string;
  text?: string;
  regex?: string | RegexPreset;
  preset?: RegexPreset;
  pages?: string | number | number[];
  removeMetadata?: boolean | string;
  caseSensitive?: boolean | string;
  wholeWord?: boolean | string;
  redactionColor?: string;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface RedactionValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
  fileSize?: number;
  parsedCoordinates?: RedactionCoordinate[];
  parsedPages?: number[];
  parsedRegex?: RegExp;
}

export interface RedactionSummary {
  mode: DetectionMode;
  typesApplied: RedactionType[];
  totalItemsRemoved: number;
  textMatchesRemoved: number;
  imagesRemoved: number;
  areasRedacted: number;
  pagesRedacted: number;
  metadataRemoved: boolean;
  pagesAffected: number[];
}

export interface RedactPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  pageCount: number;
  fileSize: number;
  summary: RedactionSummary;
  itemsRemoved: number;
  metadataRemoved: boolean;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}

export const REGEX_PRESET_MAP: Record<string, RegExp> = {
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi,
  phone: /(\+?\d{1,4}[-.\s]?)?(\(?\d{2,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{3,5}/g,
  'phone-number': /(\+?\d{1,4}[-.\s]?)?(\(?\d{2,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{3,5}/g,
  'credit-card': /\b(?:\d[ -]*?){13,19}\b/g,
  creditcard: /\b(?:\d[ -]*?){13,19}\b/g,
  aadhaar: /\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/g,
  'aadhaar-number': /\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/g,
  pan: /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/gi,
  'pan-number': /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/gi,
  passport: /\b[A-PR-WYa-pr-wy][1-9]\d\s?\d{4}[1-9]\b/gi,
  'passport-number': /\b[A-PR-WYa-pr-wy][1-9]\d\s?\d{4}[1-9]\b/gi,
  iban: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/gi,
  'bank-account': /\b\d{9,18}\b/g,
  bankaccount: /\b\d{9,18}\b/g,
};
