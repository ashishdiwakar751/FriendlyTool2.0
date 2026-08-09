/**
 * Delete Pages PDF Tool - Type Definitions
 */

export type DeleteMode =
  | 'single'
  | 'single-page'
  | 'multiple'
  | 'multiple-pages'
  | 'range'
  | 'page-range'
  | 'mixed';

export interface DeletePageRange {
  start: number;
  end: number;
}

export interface DeletePdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface DeletePdfOptions {
  mode?: DeleteMode | string;
  pages?: string | number | (number | string)[];
  ranges?: string | DeletePageRange | (string | DeletePageRange)[];
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface DeletePdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  mode: string;
  originalPageCount: number;
  deletedPageCount: number;
  remainingPageCount: number;
  deletedPages: number[];
  remainingPages: number[];
  downloadInformation: DownloadInfo;
  processingTimeMs: number;
}

export interface DeleteValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedMode?: string;
  pagesToDelete?: number[];
  originalPageCount?: number;
  remainingPages?: number[];
}
