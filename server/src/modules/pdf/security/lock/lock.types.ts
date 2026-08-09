/**
 * Lock PDF (Password Protection) - Types
 */

import { EncryptionLevel, PermissionOptions, SecurityMetadata } from '../security.types.js';

export type SupportedEncryption = 'AES-128' | 'AES-256' | 'AES_128' | 'AES_256';

export interface LockPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface LockPdfPermissions {
  print?: boolean | 'none' | 'lowResolution' | 'highResolution';
  copy?: boolean;
  modify?: boolean;
  annotate?: boolean;
  fillForms?: boolean;
  extractContent?: boolean;
  accessibility?: boolean;
}

export interface LockPdfOptions {
  password: string;
  ownerPassword?: string;
  encryption?: SupportedEncryption;
  permissions?: LockPdfPermissions | Partial<PermissionOptions>;
  overwrite?: boolean;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface LockValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedEncryption?: 'AES_128' | 'AES_256';
  normalizedPermissions?: PermissionOptions;
}

export interface LockPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  securityMetadata: SecurityMetadata;
  encryptionType: string;
  permissions: PermissionOptions;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
