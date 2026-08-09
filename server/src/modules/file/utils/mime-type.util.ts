import {
  EXTENSION_TO_MIME_MAP,
  MIME_TO_EXTENSION_MAP,
} from '../constants/upload.constants.js';
import { SupportedFileType, SupportedMimeType } from '../types/file.types.js';

/**
 * Retrieves standard MIME type associated with a supported extension.
 */
export function getMimeTypeFromExtension(extension: string): SupportedMimeType | null {
  const normalizedExt = extension.toLowerCase().replace(/^\.+/, '') as SupportedFileType;
  return EXTENSION_TO_MIME_MAP[normalizedExt] || null;
}

/**
 * Retrieves standard file extension associated with a supported MIME type.
 */
export function getExtensionFromMimeType(mimeType: string): SupportedFileType | null {
  return MIME_TO_EXTENSION_MAP[mimeType as SupportedMimeType] || null;
}

/**
 * Checks whether a given MIME type is within the allowed MIME types whitelist.
 */
export function isValidMimeType(
  mimeType: string,
  allowedMimeTypes?: SupportedMimeType[]
): boolean {
  if (!mimeType) return false;
  const targetList = allowedMimeTypes || Object.values(EXTENSION_TO_MIME_MAP);
  return targetList.includes(mimeType as SupportedMimeType);
}

/**
 * Validates that the provided MIME type matches the file extension.
 */
export function isMatchingMimeAndExtension(mimeType: string, extension: string): boolean {
  const expectedMime = getMimeTypeFromExtension(extension);
  if (!expectedMime) return false;

  // Handle jpeg/jpg equivalence
  if (
    (extension.toLowerCase() === 'jpg' || extension.toLowerCase() === 'jpeg') &&
    mimeType === 'image/jpeg'
  ) {
    return true;
  }

  return expectedMime === mimeType;
}
