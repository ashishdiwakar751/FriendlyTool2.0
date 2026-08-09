/**
 * Split PDF Tool - Type Definitions
 */

export type SplitMode = 'every-page' | 'range' | 'custom';

export interface PageRange {
  start: number;
  end: number;
}

export interface SplitPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface SplitPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  customFilename?: string;
  mode: SplitMode;
  ranges?: string | PageRange[];
  pages?: string | number[];
}

export interface SplitOutputFileResult {
  fileId: string;
  filename: string;
  size: number;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
}

export interface SplitPdfResult {
  jobId: string;
  mode: SplitMode;
  totalFilesGenerated: number;
  files: SplitOutputFileResult[];
  processingTimeMs: number;
}

export interface SplitValidationResult {
  isValid: boolean;
  errors: string[];
  parsedRanges?: PageRange[];
}
