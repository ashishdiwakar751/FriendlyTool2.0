/**
 * PDF Security Service - Generic Reusable Foundation Service
 */

import fs from 'node:fs/promises';
import { IPDFSecurityService } from './security.interface.js';
import {
  EncryptionLevel,
  SecurityExecutionOptions,
  SecurityMetadata,
  SecurityOperation,
} from './security.types.js';
import { SecurityUtil } from './security.util.js';
import { SecurityValidatorUtil } from './security-validator.util.js';

export class PDFSecurityService implements IPDFSecurityService {
  private validator: SecurityValidatorUtil;

  constructor(validator?: SecurityValidatorUtil) {
    this.validator = validator ?? new SecurityValidatorUtil();
  }

  /**
   * Inspect document header / structure and return security metadata
   */
  public async loadDocument(filePathOrBuffer: string | Buffer): Promise<SecurityMetadata> {
    let buffer: Buffer;
    if (typeof filePathOrBuffer === 'string') {
      buffer = await fs.readFile(filePathOrBuffer);
    } else {
      buffer = filePathOrBuffer;
    }

    const { isEncrypted, level, algorithm } = await this.validator.detectEncryptedPdf(buffer);
    return SecurityUtil.createSecurityMetadata(isEncrypted, level ?? 'NONE', {
      encryptionAlgorithm: algorithm,
    });
  }

  /**
   * Detect encryption details for a document
   */
  public async detectEncryption(
    filePathOrBuffer: string | Buffer
  ): Promise<{ isEncrypted: boolean; level: EncryptionLevel; algorithm?: string }> {
    const metadata = await this.loadDocument(filePathOrBuffer);
    return {
      isEncrypted: metadata.isEncrypted,
      level: metadata.encryptionLevel,
      algorithm: metadata.encryptionAlgorithm,
    };
  }

  /**
   * Validate execution options for a security operation
   */
  public async validate(
    options: SecurityExecutionOptions
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    if (!options.operation) {
      errors.push('Security operation type is required');
    }

    if (options.passwordOptions) {
      const passwordRes = this.validator.validateEncryptionOptions(
        options.passwordOptions,
        options.encryptionLevel
      );
      if (!passwordRes.isValid) {
        errors.push(...passwordRes.errors);
      }
    }

    if (options.permissionOptions) {
      const permRes = this.validator.validatePermissions(options.permissionOptions);
      if (!permRes.isValid) {
        errors.push(...permRes.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Prepare options prior to execution (normalize permissions, defaults, timeout)
   */
  public async prepareExecution(
    options: SecurityExecutionOptions
  ): Promise<SecurityExecutionOptions> {
    const normalizedPermissions = options.permissionOptions
      ? SecurityUtil.normalizePermissions(options.permissionOptions)
      : undefined;

    return {
      ...options,
      permissionOptions: normalizedPermissions,
      encryptionLevel: options.encryptionLevel ?? 'AES_256',
      timeoutMs: options.timeoutMs ?? 60000,
    };
  }

  /**
   * Estimate memory consumption for an operation
   */
  public estimateMemory(fileSize: number, operation: SecurityOperation): number {
    return SecurityUtil.estimateMemoryUsage(fileSize, operation);
  }

  /**
   * Helper to clean up temporary files safely
   */
  public async cleanup(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch {
      // Ignore if file does not exist or unlinking fails
    }
  }
}
