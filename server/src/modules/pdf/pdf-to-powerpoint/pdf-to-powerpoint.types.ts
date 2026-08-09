/**
 * PDF to PowerPoint (PPTX) Converter Tool - Types & Interfaces
 */

export type PdfToPowerPointMode = 'entire' | 'selected' | 'range' | 'mixed';

export interface PageRangeSpec {
  start: number;
  end: number;
}

export interface PdfToPowerPointInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToPowerPointOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
  mode?: PdfToPowerPointMode;
  pages?: string | number | (number | string)[];
  ranges?: string | PageRangeSpec | (string | PageRangeSpec)[];
}

export interface GeneratedPptxMetadata {
  fileId: string;
  filename: string;
  size: number;
  mimeType: string;
  slidesCount: number;
  totalTextElements: number;
  totalImagesCount: number;
  totalTablesCount: number;
  totalShapesCount: number;
  sha256: string;
  downloadUrl: string;
  downloadToken: string;
  createdAt: Date;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
  expiresAt?: Date;
}

export interface PdfToPowerPointResult {
  jobId: string;
  totalPagesProcessed: number;
  slidesGenerated: number;
  presentationMetadata: GeneratedPptxMetadata;
  downloadInformation: DownloadInfo;
  processingTimeMs: number;
}

export interface PdfToPowerPointValidationResult {
  isValid: boolean;
  errors: string[];
  totalPdfPages?: number;
  targetPages?: number[];
  normalizedMode?: PdfToPowerPointMode;
}

export interface SlideElement {
  type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'table' | 'image' | 'shape' | 'hyperlink';
  text: string;
  level?: number;
  href?: string;
  tableData?: string[][];
  shapeType?: string;
  position?: { x: number; y: number; width: number; height: number };
}

export interface ExtractedSlideContent {
  pageNumber: number;
  title: string;
  elements: SlideElement[];
  rawText: string;
  hasImages: boolean;
  hasTables: boolean;
  hasShapes: boolean;
}
