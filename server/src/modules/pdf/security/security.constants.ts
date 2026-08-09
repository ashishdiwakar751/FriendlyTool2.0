/**
 * PDF Security Foundation Constants
 */

import { EncryptionLevel, SecurityErrorCode, PermissionOptions } from './security.types.js';

export const SUPPORTED_ENCRYPTION_LEVELS: readonly EncryptionLevel[] = [
  'AES_128',
  'AES_256',
] as const;

export const LEGACY_ENCRYPTION_LEVELS: readonly EncryptionLevel[] = [
  'RC4_40',
  'RC4_128',
] as const;

export const DEFAULT_ENCRYPTION_LEVEL: EncryptionLevel = 'AES_256';

export const PERMISSION_FLAGS = {
  PRINT_LOW: 'printLow',
  PRINT_HIGH: 'printHigh',
  MODIFY: 'modify',
  COPY: 'copy',
  ANNOTATE: 'annotate',
  FILL_FORMS: 'fillForms',
  ACCESSIBILITY: 'accessibility',
  DOCUMENT_ASSEMBLY: 'documentAssembly',
} as const;

export const DEFAULT_PERMISSIONS: PermissionOptions = {
  printing: 'highResolution',
  modifying: true,
  copying: true,
  annotating: true,
  fillingForms: true,
  contentAccessibility: true,
  documentAssembly: true,
};

export const MIN_PASSWORD_LENGTH = 4;
export const MAX_PASSWORD_LENGTH = 128;
export const DEFAULT_SECURITY_TIMEOUT_MS = 60000;

export const STANDARD_SECURITY_ERROR_MESSAGES: Record<SecurityErrorCode, string> = {
  INVALID_PASSWORD: 'The password provided is invalid or incorrect.',
  PASSWORD_TOO_SHORT: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
  PASSWORD_TOO_LONG: `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters long.`,
  PASSWORD_REQUIRED: 'A password is required for this security operation.',
  CONFIRMATION_MISMATCH: 'User password and confirmation password do not match.',
  UNSUPPORTED_ENCRYPTION: 'The PDF uses an unsupported legacy or proprietary encryption algorithm.',
  INVALID_PERMISSIONS: 'One or more specified permission flags are invalid.',
  FILE_CORRUPTED: 'The PDF file appears to be corrupted or structurally unreadable.',
  SIGNATURE_INVALID: 'The digital signature verification failed or signature is invalid.',
  SIGNATURE_NOT_FOUND: 'No digital signature was found in the PDF file.',
  VALIDATION_FAILED: 'Security validation checks failed.',
  ENGINE_ERROR: 'An error occurred within the security processing engine.',
  TIMEOUT_ERROR: 'The security operation timed out before completing.',
  FILE_NOT_FOUND: 'The specified input file was not found.',
  UNKNOWN_ERROR: 'An unknown error occurred during security processing.',
};
