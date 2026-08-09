export interface HtmlToPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface HtmlToPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
  htmlContent?: string;
}

export interface HtmlToPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  size: number;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
  processingTimeMs: number;
}
