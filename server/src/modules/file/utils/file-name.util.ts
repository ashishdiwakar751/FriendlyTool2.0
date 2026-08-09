import { randomUUID } from 'crypto';
import path from 'path';
import {
  EXECUTABLE_EXTENSIONS,
  PATH_TRAVERSAL_REGEX,
  SANITIZE_FILENAME_REGEX,
} from '../constants/upload.constants.js';
import { SupportedFileType } from '../types/file.types.js';

/**
 * Safely extracts and normalizes the lowercase extension from a filename without leading dot.
 */
export function getFileExtension(fileName: string): string {
  if (!fileName) return '';
  const ext = path.extname(fileName).toLowerCase();
  return ext.startsWith('.') ? ext.slice(1) : ext;
}

/**
 * Checks whether a filename contains multiple extensions (e.g. 'document.pdf.exe').
 */
export function hasDoubleExtension(fileName: string): boolean {
  if (!fileName) return false;
  
  // Strip path separators before splitting filename parts
  const baseName = path.basename(fileName);
  const parts = baseName.split('.').filter((part) => part.length > 0);
  
  if (parts.length > 2) {
    return true;
  }
  
  if (parts.length === 2) {
    const firstExt = parts[0].toLowerCase();
    const secondExt = parts[1].toLowerCase();
    // If the intermediate segment looks like an extension or second segment is executable
    if (EXECUTABLE_EXTENSIONS.has(secondExt) || EXECUTABLE_EXTENSIONS.has(firstExt)) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether a filename represents a hidden file (starts with dot '.').
 */
export function isHiddenFile(fileName: string): boolean {
  if (!fileName) return false;
  const baseName = path.basename(fileName);
  return baseName.startsWith('.');
}

/**
 * Checks whether a filename contains path traversal signatures or null bytes.
 */
export function hasPathTraversal(fileName: string): boolean {
  if (!fileName) return false;
  return PATH_TRAVERSAL_REGEX.test(fileName) || fileName.includes('/') || fileName.includes('\\');
}

/**
 * Sanitizes a filename to prevent filename injection, shell exploits, and path traversal.
 */
export function sanitizeFileName(fileName: string): string {
  if (!fileName) return 'unnamed_file';

  // Extract base filename only to discard path information
  let cleanName = path.basename(fileName);

  // Remove null bytes
  cleanName = cleanName.replace(/\0/g, '');

  // Strip path traversal attempts
  cleanName = cleanName.replace(/\.\.[\/\\]/g, '');

  // Replace invalid characters with underscores
  cleanName = cleanName.replace(SANITIZE_FILENAME_REGEX, '_');

  // Prevent hidden file prefixing
  cleanName = cleanName.replace(/^\.+/, '');

  // Limit filename length to 200 characters max
  if (cleanName.length > 200) {
    const ext = getFileExtension(cleanName);
    const base = cleanName.slice(0, 190);
    cleanName = ext ? `${base}.${ext}` : base;
  }

  return cleanName || 'unnamed_file';
}

/**
 * Generates a unique UUID v4 filename while preserving the original safe extension.
 */
export function generateUuidFileName(originalFileName: string): string {
  const extension = getFileExtension(originalFileName);
  const uuid = randomUUID();
  return extension ? `${uuid}.${extension}` : uuid;
}
