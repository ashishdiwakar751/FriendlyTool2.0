export interface PdfToHtmlInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToHtmlOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
}

export interface PdfToHtmlResult {
  jobId: string;
  fileId: string;
  filename: string;
  size: number;
  htmlContent: string;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
  processingTimeMs: number;
}
