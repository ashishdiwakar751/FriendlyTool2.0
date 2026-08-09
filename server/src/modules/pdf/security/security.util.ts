/**
 * PDF Security Foundation Utilities
 */

import crypto from 'node:crypto';
import path from 'node:path';
import {
  EncryptionLevel,
  PermissionOptions,
  SecurityMetadata,
  SecurityOperation,
} from './security.types.js';
import {
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_LENGTH,
  DEFAULT_PERMISSIONS,
  SUPPORTED_ENCRYPTION_LEVELS,
  LEGACY_ENCRYPTION_LEVELS,
} from './security.constants.js';

export class SecurityUtil {
  /**
   * Validate password string length and basic constraints
   */
  public static validatePassword(password?: string): { isValid: boolean; error?: string } {
    if (!password) {
      return { isValid: false, error: 'Password cannot be empty' };
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return {
        isValid: false,
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      };
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
      return {
        isValid: false,
        error: `Password must not exceed ${MAX_PASSWORD_LENGTH} characters`,
      };
    }
    return { isValid: true };
  }

  /**
   * Parse permission options from input object
   */
  public static parsePermissions(input?: Partial<PermissionOptions>): PermissionOptions {
    if (!input) {
      return { ...DEFAULT_PERMISSIONS };
    }

    return {
      printing: input.printing ?? DEFAULT_PERMISSIONS.printing,
      modifying: input.modifying ?? DEFAULT_PERMISSIONS.modifying,
      copying: input.copying ?? DEFAULT_PERMISSIONS.copying,
      annotating: input.annotating ?? DEFAULT_PERMISSIONS.annotating,
      fillingForms: input.fillingForms ?? DEFAULT_PERMISSIONS.fillingForms,
      contentAccessibility:
        input.contentAccessibility ?? DEFAULT_PERMISSIONS.contentAccessibility,
      documentAssembly:
        input.documentAssembly ?? DEFAULT_PERMISSIONS.documentAssembly,
    };
  }

  /**
   * Normalize permissions into a standardized format
   */
  public static normalizePermissions(permissions?: Partial<PermissionOptions>): PermissionOptions {
    const parsed = this.parsePermissions(permissions);
    return {
      printing:
        parsed.printing === 'highResolution' || parsed.printing === 'lowResolution'
          ? parsed.printing
          : 'none',
      modifying: Boolean(parsed.modifying),
      copying: Boolean(parsed.copying),
      annotating: Boolean(parsed.annotating),
      fillingForms: Boolean(parsed.fillingForms),
      contentAccessibility: Boolean(parsed.contentAccessibility),
      documentAssembly: Boolean(parsed.documentAssembly),
    };
  }

  /**
   * Detect encryption level from raw filter name / revision
   */
  public static detectEncryptionLevel(filterName?: string, revision?: number): EncryptionLevel {
    if (!filterName) {
      return 'NONE';
    }
    const filterLower = filterName.toLowerCase();
    if (filterLower.includes('aes') && (revision === 5 || revision === 6)) {
      return 'AES_256';
    }
    if (filterLower.includes('aes') || revision === 4) {
      return 'AES_128';
    }
    if (revision === 2) {
      return 'RC4_40';
    }
    if (revision === 3) {
      return 'RC4_128';
    }
    return 'NONE';
  }

  /**
   * Check if an encryption level is legacy (e.g. RC4)
   */
  public static isLegacyEncryption(level: EncryptionLevel): boolean {
    return (LEGACY_ENCRYPTION_LEVELS as readonly string[]).includes(level);
  }

  /**
   * Check if an encryption level is supported
   */
  public static isSupportedEncryption(level: EncryptionLevel): boolean {
    return (SUPPORTED_ENCRYPTION_LEVELS as readonly string[]).includes(level);
  }

  /**
   * Construct standard SecurityMetadata
   */
  public static createSecurityMetadata(
    isEncrypted = false,
    level: EncryptionLevel = 'NONE',
    options?: Partial<SecurityMetadata>
  ): SecurityMetadata {
    return {
      isEncrypted,
      encryptionLevel: level,
      encryptionAlgorithm: options?.encryptionAlgorithm ?? (isEncrypted ? level : undefined),
      hasUserPassword: options?.hasUserPassword ?? false,
      hasOwnerPassword: options?.hasOwnerPassword ?? false,
      permissions: options?.permissions ? this.normalizePermissions(options.permissions) : undefined,
      isSigned: options?.isSigned ?? false,
      signatureCount: options?.signatureCount ?? 0,
      signatures: options?.signatures ?? [],
    };
  }

  /**
   * Format metadata into readable structure
   */
  public static formatSecurityMetadata(metadata: SecurityMetadata): Record<string, unknown> {
    return {
      encrypted: metadata.isEncrypted,
      encryptionLevel: metadata.encryptionLevel,
      algorithm: metadata.encryptionAlgorithm || 'N/A',
      userPasswordSet: metadata.hasUserPassword ?? false,
      ownerPasswordSet: metadata.hasOwnerPassword ?? false,
      signed: metadata.isSigned ?? false,
      signaturesCount: metadata.signatureCount ?? 0,
      permissionsSummary: metadata.permissions ?? null,
    };
  }

  /**
   * Generate UUID for security operations
   */
  public static generateSecurityOperationId(prefix = 'sec'): string {
    const uuid = crypto.randomUUID();
    return `${prefix}_${uuid}`;
  }

  /**
   * Estimate memory consumption for security operations
   */
  public static estimateMemoryUsage(fileSizeBytes: number, operation: SecurityOperation): number {
    const baseMultiplierMap: Record<SecurityOperation, number> = {
      LOCK: 2.5,
      UNLOCK: 2.0,
      SIGN: 3.0,
      VERIFY_SIGNATURE: 1.5,
      REDACT: 3.5,
      ENCRYPT: 2.5,
      DECRYPT: 2.0,
      PERMISSIONS: 1.5,
    };

    const multiplier = baseMultiplierMap[operation] ?? 2.0;
    const estimated = Math.ceil(fileSizeBytes * multiplier);
    return Math.max(10 * 1024 * 1024, estimated);
  }

  /**
   * Generate safe filename for security outputs
   */
  public static generateSafeSecurityFilename(originalName: string, prefix = 'secured'): string {
    const ext = path.extname(originalName) || '.pdf';
    const base = path.basename(originalName, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const timestamp = Date.now();
    return `${prefix}_${base}_${timestamp}${ext}`;
  }
}
