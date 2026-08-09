/**
 * PDF Security Foundation Interfaces
 */

import {
  SecurityOperation,
  SecurityExecutionOptions,
  SecurityExecutionResult,
  EncryptionLevel,
  PDFPasswordOptions,
  PermissionOptions,
  SecurityMetadata,
} from './security.types.js';

export interface IPDFSecurityEngine {
  readonly name: string;
  readonly supportedOperations: SecurityOperation[];
  supportsEncryption(level: EncryptionLevel): boolean;
  process(options: SecurityExecutionOptions): Promise<SecurityExecutionResult>;
}

export interface IPDFSecurityValidator {
  validatePasswordStrength(password?: string): { isValid: boolean; score: number; errors: string[] };
  validateEncryptionOptions(
    options?: PDFPasswordOptions,
    level?: EncryptionLevel
  ): { isValid: boolean; errors: string[] };
  validatePermissions(permissions?: Partial<PermissionOptions>): { isValid: boolean; errors: string[] };
  detectEncryptedPdf(
    input: string | Buffer
  ): Promise<{ isEncrypted: boolean; level?: EncryptionLevel; algorithm?: string }>;
  detectUnsupportedEncryption(
    input: string | Buffer
  ): Promise<{ isUnsupported: boolean; reason?: string }>;
  validateSecurityMetadata(metadata?: Partial<SecurityMetadata>): { isValid: boolean; errors: string[] };
}

export interface IPDFSecurityOperation {
  readonly id: string;
  readonly operation: SecurityOperation;
  readonly options: SecurityExecutionOptions;
  readonly createdAt: Date;
}

export interface IPDFSecurityService {
  loadDocument(filePathOrBuffer: string | Buffer): Promise<SecurityMetadata>;
  detectEncryption(
    filePathOrBuffer: string | Buffer
  ): Promise<{ isEncrypted: boolean; level: EncryptionLevel; algorithm?: string }>;
  validate(options: SecurityExecutionOptions): Promise<{ isValid: boolean; errors: string[] }>;
  prepareExecution(options: SecurityExecutionOptions): Promise<SecurityExecutionOptions>;
  estimateMemory(fileSize: number, operation: SecurityOperation): number;
  cleanup(filePath: string): Promise<void>;
}
