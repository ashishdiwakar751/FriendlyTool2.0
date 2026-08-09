export interface PdfToZipInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface PdfToZipOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
}

export interface PdfToZipResult {
  jobId: string;
  fileId: string;
  filename: string;
  size: number;
  downloadUrl: string;
  downloadToken: string;
  fileCount: number;
  processingTimeMs: number;
}
