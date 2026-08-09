/**
 * PDF to Word (DOCX) Converter Tool - Type Definitions
 */

export type PdfToWordMode =
  | 'entire'
  | 'entire-document'
  | 'entire_document'
  | 'all'
  | 'selected'
  | 'selected-pages'
  | 'selected_pages'
  | 'range'
  | 'page-range'
  | 'page_range'
  | 'mixed';

export interface PageRangeSpec {
  start: number;
  end: number;
}

export interface PdfToWordInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToWordOptions {
  mode?: PdfToWordMode | string;
  pages?: string | number | (number | string)[];
  ranges?: string | PageRangeSpec | (string | PageRangeSpec)[];
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface GeneratedDocxMetadata {
  fileId: string;
  filename: string;
  size: number;
  mimeType: string;
  pageCount: number;
  wordCount: number;
  sha256: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface PdfToWordResult {
  jobId: string;
  totalPagesConverted: number;
  docxMetadata: GeneratedDocxMetadata;
  downloadInformation: DownloadInfo;
  processingTimeMs: number;
}

export interface PdfToWordValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedMode?: PdfToWordMode;
  targetPages?: number[];
}
