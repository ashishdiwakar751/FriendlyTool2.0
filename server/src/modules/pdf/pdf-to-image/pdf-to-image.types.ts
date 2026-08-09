/**
 * PDF to Image Converter Tool - Type Definitions
 */

export type PdfToImageMode =
  | 'every-page'
  | 'every_page'
  | 'every'
  | 'all'
  | 'page-range'
  | 'page_range'
  | 'range'
  | 'selected-pages'
  | 'selected_pages'
  | 'selected'
  | 'mixed';

export type PdfToImageFormat = 'PNG' | 'JPG' | 'JPEG' | 'WEBP';

export type PdfToImageQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ORIGINAL';

export type PdfToImageDpi = 72 | 96 | 150 | 200 | 300;

export interface PageRangeSpec {
  start: number;
  end: number;
}

export interface PdfToImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToImageOptions {
  mode?: PdfToImageMode | string;
  format?: PdfToImageFormat | string;
  quality?: PdfToImageQuality | string;
  dpi?: PdfToImageDpi | number | string;
  pages?: string | number | (number | string)[];
  ranges?: string | PageRangeSpec | (string | PageRangeSpec)[];
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface GeneratedImageFile {
  fileId: string;
  filename: string;
  size: number;
  pageNumber: number;
  format: PdfToImageFormat;
  mimeType: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface PdfToImageResult {
  jobId: string;
  originalPageCount: number;
  generatedImageCount: number;
  outputFormat: PdfToImageFormat;
  quality: PdfToImageQuality;
  dpi: PdfToImageDpi;
  outputFiles: GeneratedImageFile[];
  downloadInformation: DownloadInfo[];
  processingTimeMs: number;
}

export interface PdfToImageValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedMode?: PdfToImageMode;
  normalizedFormat?: PdfToImageFormat;
  normalizedQuality?: PdfToImageQuality;
  normalizedDpi?: PdfToImageDpi;
  targetPages?: number[];
}
