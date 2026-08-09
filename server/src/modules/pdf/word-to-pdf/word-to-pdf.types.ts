/**
 * Word (DOCX) to PDF Converter Tool - Types & Interfaces
 */

export type WordToPdfPageSize = 'A4' | 'Letter' | 'Legal' | 'A3' | 'A5' | 'Auto';
export type WordToPdfOrientation = 'Portrait' | 'Landscape' | 'Auto';
export type WordToPdfMarginPreset = 'None' | 'Small' | 'Medium' | 'Large' | 'Custom';

export interface WordToPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface WordToPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
  pageSize?: WordToPdfPageSize;
  orientation?: WordToPdfOrientation;
  margin?: WordToPdfMarginPreset | number;
  preserveFormatting?: boolean;
}

export interface GeneratedPdfMetadata {
  filename: string;
  originalFilename: string;
  fileSize: number;
  mimeType: string;
  sha256: string;
  pageCount: number;
  wordCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
  createdAt: Date;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
  expiresAt?: Date;
}

export interface WordToPdfResult {
  jobId: string;
  metadata: GeneratedPdfMetadata;
  download: DownloadInfo;
  processingTimeMs: number;
}

export interface WordToPdfValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedPageSize?: WordToPdfPageSize;
  normalizedOrientation?: WordToPdfOrientation;
  normalizedMarginPt?: number;
}

export type DocxElementType = 'heading' | 'paragraph' | 'list_item' | 'table' | 'image' | 'hyperlink';
export type DocxHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface DocxHyperlink {
  text: string;
  targetUrl: string;
}

export interface DocxImage {
  buffer: Buffer;
  mimeType: string;
  width?: number;
  height?: number;
  relationshipId?: string;
  fileName?: string;
}

export interface DocxTable {
  rows: string[][];
  colCount: number;
  rowCount: number;
}

export interface DocxElement {
  type: DocxElementType;
  text?: string;
  headingLevel?: DocxHeadingLevel;
  listBullet?: string;
  listNumber?: number;
  hyperlink?: DocxHyperlink;
  table?: DocxTable;
  image?: DocxImage;
  isBold?: boolean;
  isItalic?: boolean;
  isUnderline?: boolean;
}

export interface DocxParsedDocument {
  elements: DocxElement[];
  rawText: string;
  wordCount: number;
  paragraphCount: number;
  headingCount: number;
  tableCount: number;
  imageCount: number;
  images: Map<string, DocxImage>;
  hyperlinks: Map<string, string>;
  isProtected?: boolean;
}
