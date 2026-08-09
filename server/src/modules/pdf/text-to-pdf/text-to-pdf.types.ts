export interface TextToPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface TextToPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
  textContent?: string;
  fontSize?: number;
  fontFamily?: string;
  margin?: number;
}

export interface TextToPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  size: number;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
  processingTimeMs: number;
}
