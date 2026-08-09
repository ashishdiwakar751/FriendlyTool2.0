/**
 * Image to PDF Converter Tool - Type Definitions
 */

export type ImageToPdfFormat = 'PNG' | 'JPG' | 'JPEG' | 'WEBP' | 'BMP' | 'GIF' | 'TIFF';

export type ImageToPdfPageSize = 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal' | 'Auto';

export type ImageToPdfOrientation = 'Portrait' | 'Landscape' | 'Auto';

export type ImageToPdfMarginPreset = 'None' | 'Small' | 'Medium' | 'Large' | 'Custom';

export type ImageToPdfFitMode = 'Contain' | 'Cover' | 'Stretch' | 'Original Size' | 'Original';

export interface ImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface ImageToPdfOptions {
  pageSize?: ImageToPdfPageSize | string;
  orientation?: ImageToPdfOrientation | string;
  margin?: ImageToPdfMarginPreset | number | string;
  fit?: ImageToPdfFitMode | string;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
}

export interface GeneratedPdfMetadata {
  fileId: string;
  filename: string;
  size: number;
  mimeType: string;
  pageCount: number;
  pageSize: ImageToPdfPageSize;
  orientation: ImageToPdfOrientation;
  fitMode: ImageToPdfFitMode;
  margin: number;
  hash: string;
}

export interface ImageToPdfResult {
  jobId: string;
  imageCount: number;
  generatedPdfMetadata: GeneratedPdfMetadata;
  downloadInformation: DownloadInfo;
  processingTimeMs: number;
}

export interface ImageToPdfValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedPageSize?: ImageToPdfPageSize;
  normalizedOrientation?: ImageToPdfOrientation;
  normalizedMarginPreset?: ImageToPdfMarginPreset;
  normalizedMarginPt?: number;
  normalizedFitMode?: ImageToPdfFitMode;
}
