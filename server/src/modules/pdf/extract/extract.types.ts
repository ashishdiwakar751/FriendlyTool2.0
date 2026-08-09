/**
 * Extract Pages PDF Tool - Type Definitions
 */

export type ExtractMode =
  | 'single'
  | 'single-page'
  | 'multiple'
  | 'multiple-pages'
  | 'range'
  | 'page-range'
  | 'mixed';

export interface ExtractPageRange {
  start: number;
  end: number;
}

export interface ExtractChunkSpec {
  start: number;
  end: number;
  label: string;
  pages: number[];
}

export interface ExtractPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface ExtractPdfOptions {
  mode?: ExtractMode | string;
  pages?: string | number | (number | string)[];
  ranges?: string | ExtractPageRange | (string | ExtractPageRange)[];
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface ExtractOutputFileResult {
  fileId: string;
  filename: string;
  size: number;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
  extractedPages: number[];
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface ExtractPdfResult {
  jobId: string;
  mode: string;
  totalExtractedPages: number;
  totalFilesGenerated: number;
  outputFiles: ExtractOutputFileResult[];
  downloadInformation: DownloadInfo[];
  processingTimeMs: number;
}

export interface ExtractValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedMode?: string;
  chunks?: ExtractChunkSpec[];
  allPages?: number[];
}
