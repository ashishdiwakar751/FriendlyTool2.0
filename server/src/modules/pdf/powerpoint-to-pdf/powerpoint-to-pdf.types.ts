/**
 * PowerPoint (PPTX) to PDF Converter Tool - Types & Interfaces
 */

export type PowerPointToPdfPageSize = 'A4' | 'Letter' | 'Legal' | 'Auto' | 'Slide';
export type PowerPointToPdfOrientation = 'Portrait' | 'Landscape' | 'Auto';

export interface PowerPointToPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PowerPointToPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
  pageSize?: PowerPointToPdfPageSize;
  orientation?: PowerPointToPdfOrientation;
  preserveFormatting?: boolean;
}

export interface GeneratedPdfMetadata {
  filename: string;
  originalFilename: string;
  fileSize: number;
  mimeType: string;
  sha256: string;
  pageCount: number;
  slideCount: number;
  shapeCount: number;
  textCount: number;
  imageCount: number;
  tableCount: number;
  createdAt: Date;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
  expiresAt?: Date;
}

export interface PowerPointToPdfResult {
  jobId: string;
  metadata: GeneratedPdfMetadata;
  download: DownloadInfo;
  processingTimeMs: number;
}

export interface PowerPointToPdfValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedPageSize?: PowerPointToPdfPageSize;
  normalizedOrientation?: PowerPointToPdfOrientation;
}

export interface PptxSlideDimensions {
  widthPt: number;
  heightPt: number;
  widthEmu: number;
  heightEmu: number;
}

export interface PptxHyperlink {
  text: string;
  targetUrl: string;
}

export interface PptxImage {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}

export interface PptxTableCell {
  text: string;
  isHeader?: boolean;
  isBold?: boolean;
  fontSizePt?: number;
  colorHex?: string;
  backgroundColorHex?: string;
}

export interface PptxTable {
  rows: PptxTableCell[][];
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  colCount: number;
  rowCount: number;
}

export interface PptxTextRun {
  text: string;
  isBold?: boolean;
  isItalic?: boolean;
  isUnderline?: boolean;
  fontSizePt?: number;
  colorHex?: string;
  fontFamily?: string;
  hyperlink?: PptxHyperlink;
}

export interface PptxParagraph {
  runs: PptxTextRun[];
  align?: 'left' | 'center' | 'right' | 'justify';
  bullet?: boolean;
  bulletSymbol?: string;
}

export interface PptxTextShape {
  paragraphs: PptxParagraph[];
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  backgroundColorHex?: string;
  borderColorHex?: string;
}

export interface PptxShape {
  type: string;
  name?: string;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  fillColorHex?: string;
  borderColorHex?: string;
  textShape?: PptxTextShape;
}

export interface PptxChart {
  title?: string;
  type?: string;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  seriesCount?: number;
  dataSummary?: string;
}

export interface PptxSmartArt {
  title?: string;
  nodes: string[];
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}

export interface PptxSlide {
  slideIndex: number;
  slideName: string;
  title?: string;
  dimensions: PptxSlideDimensions;
  textShapes: PptxTextShape[];
  shapes: PptxShape[];
  images: PptxImage[];
  tables: PptxTable[];
  charts: PptxChart[];
  smartArts: PptxSmartArt[];
  hyperlinks: PptxHyperlink[];
}

export interface PptxParsedPresentation {
  slides: PptxSlide[];
  slideCount: number;
  slideDimensions: PptxSlideDimensions;
  rawText: string;
  totalTextShapes: number;
  totalShapes: number;
  totalImages: number;
  totalTables: number;
  totalCharts: number;
  totalSmartArts: number;
  isProtected?: boolean;
}
