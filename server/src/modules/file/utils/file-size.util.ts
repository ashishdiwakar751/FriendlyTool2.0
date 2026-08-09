import { MAX_FILE_SIZE_BYTES } from '../constants/upload.constants.js';

/**
 * Validates that a file's size in bytes does not exceed the maximum allowed size limit.
 */
export function validateFileSize(
  sizeInBytes: number,
  maxSizeBytes: number = MAX_FILE_SIZE_BYTES
): { isValid: boolean; error?: string } {
  if (typeof sizeInBytes !== 'number' || isNaN(sizeInBytes) || sizeInBytes < 0) {
    return { isValid: false, error: 'Invalid file size byte count' };
  }

  if (sizeInBytes === 0) {
    return { isValid: false, error: 'Empty file uploads are not allowed' };
  }

  if (sizeInBytes > maxSizeBytes) {
    const formattedLimit = formatFileSize(maxSizeBytes);
    const formattedActual = formatFileSize(sizeInBytes);
    return {
      isValid: false,
      error: `File size (${formattedActual}) exceeds maximum allowed threshold of ${formattedLimit}`,
    };
  }

  return { isValid: true };
}

/**
 * Formats a file size in bytes to human-readable string units (Bytes, KB, MB, GB).
 */
export function formatFileSize(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';
  if (bytes < 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
