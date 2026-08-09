/**
 * Merge PDF Tool - Type Definitions
 */

export interface MergePdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface MergePdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  customFilename?: string;
}

export interface MergePdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  size: number;
  downloadUrl: string;
  downloadToken: string;
  expiresAt?: Date;
  pageCount: number;
  processingTimeMs: number;
  inputFilesCount: number;
}

export interface MergeValidationResult {
  isValid: boolean;
  errors: string[];
}
