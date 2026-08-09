/**
 * PDF Security Validator Utility
 */

import { IPDFSecurityValidator } from './security.interface.js';
import {
  PDFPasswordOptions,
  EncryptionLevel,
  PermissionOptions,
  SecurityMetadata,
} from './security.types.js';
import { SecurityUtil } from './security.util.js';
import {
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_LENGTH,
  SUPPORTED_ENCRYPTION_LEVELS,
} from './security.constants.js';

export class SecurityValidatorUtil implements IPDFSecurityValidator {
  /**
   * Validate password strength and return score
   */
  public validatePasswordStrength(password?: string): { isValid: boolean; score: number; errors: string[] } {
    const errors: string[] = [];
    if (!password) {
      errors.push('Password cannot be empty');
      return { isValid: false, score: 0, errors };
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
      errors.push(`Password cannot exceed ${MAX_PASSWORD_LENGTH} characters`);
    }

    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[a-z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    return {
      isValid: errors.length === 0,
      score: Math.min(score, 5),
      errors,
    };
  }

  /**
   * Validate encryption options (passwords & level)
   */
  public validateEncryptionOptions(
    options?: PDFPasswordOptions,
    level?: EncryptionLevel
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!options?.userPassword && !options?.ownerPassword) {
      errors.push('At least user password or owner password must be provided');
    }

    if (options?.userPassword) {
      const userValid = SecurityUtil.validatePassword(options.userPassword);
      if (!userValid.isValid && userValid.error) {
        errors.push(`User Password: ${userValid.error}`);
      }
    }

    if (options?.ownerPassword) {
      const ownerValid = SecurityUtil.validatePassword(options.ownerPassword);
      if (!ownerValid.isValid && ownerValid.error) {
        errors.push(`Owner Password: ${ownerValid.error}`);
      }
    }

    if (
      options?.confirmPassword !== undefined &&
      options.userPassword !== undefined &&
      options.confirmPassword !== options.userPassword
    ) {
      errors.push('User password and confirm password do not match');
    }

    if (level && !(SUPPORTED_ENCRYPTION_LEVELS as readonly string[]).includes(level)) {
      errors.push(`Unsupported encryption level: ${level}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate permissions flags
   */
  public validatePermissions(
    permissions?: Partial<PermissionOptions>
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!permissions) {
      return { isValid: true, errors: [] };
    }

    if (
      permissions.printing &&
      !['none', 'lowResolution', 'highResolution'].includes(permissions.printing)
    ) {
      errors.push('Invalid printing permission option');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Detect if a buffer or string content represents an encrypted PDF
   */
  public async detectEncryptedPdf(
    input: string | Buffer
  ): Promise<{ isEncrypted: boolean; level?: EncryptionLevel; algorithm?: string }> {
    const content = Buffer.isBuffer(input) ? input.toString('utf8', 0, Math.min(input.length, 4096)) : input;
    const isEncrypted = content.includes('/Encrypt');
    if (!isEncrypted) {
      return { isEncrypted: false, level: 'NONE' };
    }

    const isAES256 = content.includes('/AESV3') || content.includes('/StdCF');
    const level: EncryptionLevel = isAES256 ? 'AES_256' : 'AES_128';

    return {
      isEncrypted: true,
      level,
      algorithm: isAES256 ? 'AES-256' : 'Standard',
    };
  }

  /**
   * Detect unsupported encryption (e.g. legacy RC4 or unknown filter)
   */
  public async detectUnsupportedEncryption(
    input: string | Buffer
  ): Promise<{ isUnsupported: boolean; reason?: string }> {
    const content = Buffer.isBuffer(input) ? input.toString('utf8', 0, Math.min(input.length, 4096)) : input;
    if (!content.includes('/Encrypt')) {
      return { isUnsupported: false };
    }

    if (content.includes('/V 1') || content.includes('/V 2')) {
      return {
        isUnsupported: true,
        reason: 'Legacy RC4 encryption is not supported for processing',
      };
    }

    return { isUnsupported: false };
  }

  /**
   * Validate security metadata structure
   */
  public validateSecurityMetadata(
    metadata?: Partial<SecurityMetadata>
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!metadata) {
      errors.push('Security metadata object is required');
      return { isValid: false, errors };
    }

    if (typeof metadata.isEncrypted !== 'boolean') {
      errors.push('isEncrypted field must be a boolean');
    }

    if (metadata.encryptionLevel && !['NONE', 'RC4_40', 'RC4_128', 'AES_128', 'AES_256'].includes(metadata.encryptionLevel)) {
      errors.push('Invalid encryption level value in metadata');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
