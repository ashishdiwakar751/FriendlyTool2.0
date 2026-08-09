export interface PdfToTextInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToTextOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  customFilename?: string;
}

export interface PdfToTextResult {
  jobId: string;
  fileId: string;
  filename: string;
  size: number;
  extractedText: string;
  wordCount: number;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
  processingTimeMs: number;
}
