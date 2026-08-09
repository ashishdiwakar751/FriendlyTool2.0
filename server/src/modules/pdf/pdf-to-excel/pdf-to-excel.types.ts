/**
 * PDF to Excel (XLSX) Converter Tool - Types & Interfaces
 */

export type PdfToExcelMode = 'entire' | 'selected' | 'range' | 'mixed';

export interface PageRangeSpec {
  start: number;
  end: number;
}

export interface PdfToExcelInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToExcelOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
  mode?: PdfToExcelMode;
  pages?: string | number | (number | string)[];
  ranges?: string | PageRangeSpec | (string | PageRangeSpec)[];
}

export interface GeneratedWorkbookMetadata {
  filename: string;
  originalFilename: string;
  fileSize: number;
  mimeType: string;
  sha256: string;
  sheetsGenerated: number;
  totalRowsExtracted: number;
  totalColumnsExtracted: number;
  totalCellsExtracted: number;
  numericCellsCount: number;
  dateCellsCount: number;
  currencyCellsCount: number;
  textCellsCount: number;
  createdAt: Date;
}

export interface DownloadInfo {
  fileId: string;
  filename: string;
  downloadUrl: string;
  downloadToken: string;
  expiresAt?: Date;
}

export interface PdfToExcelResult {
  jobId: string;
  totalPagesProcessed: number;
  sheetsGenerated: number;
  totalRowsExtracted: number;
  metadata: GeneratedWorkbookMetadata;
  download: DownloadInfo;
  processingTimeMs: number;
}

export interface PdfToExcelValidationResult {
  isValid: boolean;
  errors: string[];
  totalPdfPages?: number;
  targetPages?: number[];
  normalizedMode?: PdfToExcelMode;
}

export type CellValueType = 'numeric' | 'currency' | 'date' | 'text';

export interface ExtractedCell {
  value: string | number;
  rawValue: string;
  type: CellValueType;
  columnIndex: number;
  rowIndex: number;
}

export interface ExtractedRow {
  rowIndex: number;
  cells: ExtractedCell[];
}

export interface ExtractedTable {
  tableIndex: number;
  pageNumber: number;
  rows: ExtractedRow[];
  maxColumns: number;
}

export interface ExtractedPageData {
  pageNumber: number;
  tables: ExtractedTable[];
  totalRows: number;
  totalColumns: number;
  rawText: string;
}
