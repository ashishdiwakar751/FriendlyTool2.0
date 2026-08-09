/**
 * Unlock PDF (Password Removal) - Types
 */

import { SecurityMetadata } from '../security.types.js';

export interface UnlockPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface UnlockPdfOptions {
  password: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
}

export interface UnlockValidationResult {
  isValid: boolean;
  errors: string[];
  detectedEncryption?: string;
}

export interface UnlockPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  securityMetadata: SecurityMetadata;
  encryptionRemoved: boolean;
  encryptionType?: string;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
