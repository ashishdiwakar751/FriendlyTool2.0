/**
 * PDF Security Foundation Types
 */

export type SecurityOperation =
  | 'LOCK'
  | 'UNLOCK'
  | 'SIGN'
  | 'VERIFY_SIGNATURE'
  | 'REDACT'
  | 'ENCRYPT'
  | 'DECRYPT'
  | 'PERMISSIONS';

export type SecurityStatus =
  | 'IDLE'
  | 'ANALYZING'
  | 'VALIDATING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED';

export type SecurityErrorCode =
  | 'INVALID_PASSWORD'
  | 'PASSWORD_TOO_SHORT'
  | 'PASSWORD_TOO_LONG'
  | 'PASSWORD_REQUIRED'
  | 'CONFIRMATION_MISMATCH'
  | 'UNSUPPORTED_ENCRYPTION'
  | 'INVALID_PERMISSIONS'
  | 'FILE_CORRUPTED'
  | 'SIGNATURE_INVALID'
  | 'SIGNATURE_NOT_FOUND'
  | 'VALIDATION_FAILED'
  | 'ENGINE_ERROR'
  | 'TIMEOUT_ERROR'
  | 'FILE_NOT_FOUND'
  | 'UNKNOWN_ERROR';

export type EncryptionLevel =
  | 'NONE'
  | 'RC4_40'
  | 'RC4_128'
  | 'AES_128'
  | 'AES_256';

export interface PDFPasswordOptions {
  userPassword?: string;
  ownerPassword?: string;
  confirmPassword?: string;
  passwordHint?: string;
}

export interface PermissionOptions {
  printing?: 'none' | 'lowResolution' | 'highResolution';
  modifying?: boolean;
  copying?: boolean;
  annotating?: boolean;
  fillingForms?: boolean;
  contentAccessibility?: boolean;
  documentAssembly?: boolean;
}

export interface SignatureInfo {
  signerName?: string;
  location?: string;
  reason?: string;
  contactInfo?: string;
  signDate?: Date;
  isCertified?: boolean;
  fieldName?: string;
  digestAlgorithm?: string;
}

export interface SecurityMetadata {
  isEncrypted: boolean;
  encryptionLevel: EncryptionLevel;
  encryptionAlgorithm?: string;
  hasUserPassword?: boolean;
  hasOwnerPassword?: boolean;
  permissions?: PermissionOptions;
  isSigned?: boolean;
  signatureCount?: number;
  signatures?: SignatureInfo[];
}

export interface SecurityExecutionOptions {
  operation: SecurityOperation;
  inputPath?: string;
  inputBuffer?: Buffer;
  outputPath?: string;
  passwordOptions?: PDFPasswordOptions;
  permissionOptions?: PermissionOptions;
  encryptionLevel?: EncryptionLevel;
  metadata?: SecurityMetadata;
  timeoutMs?: number;
}

export interface SecurityExecutionResult {
  success: boolean;
  operation: SecurityOperation;
  status: SecurityStatus;
  outputPath?: string;
  outputBuffer?: Buffer;
  metadata?: SecurityMetadata;
  error?: SecurityError;
  executionTimeMs?: number;
  memoryUsedBytes?: number;
}

export interface SecurityError {
  code: SecurityErrorCode;
  message: string;
  details?: Record<string, unknown>;
}
