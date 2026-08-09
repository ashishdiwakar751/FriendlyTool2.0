import {
  ALLOWED_EXTENSIONS,
  EXECUTABLE_EXTENSIONS,
  MAGIC_NUMBERS,
} from '../constants/upload.constants.js';
import {
  FileValidationOptions,
  FileValidationResult,
  SupportedFileType,
} from '../types/file.types.js';
import {
  getFileExtension,
  hasDoubleExtension,
  hasPathTraversal,
  isHiddenFile,
  sanitizeFileName,
} from './file-name.util.js';
import { validateFileSize } from './file-size.util.js';
import { isValidMimeType } from './mime-type.util.js';

/**
 * Validates initial bytes of a Buffer against known magic number signatures.
 */
export function validateMagicNumber(buffer: Buffer, extension: string): boolean {
  if (!buffer || buffer.length === 0) return false;

  const normalizedExt = extension.toLowerCase().replace(/^\.+/, '');

  // For text/plain and SVG files, perform string/text character verification
  if (normalizedExt === 'txt') {
    // Check if buffer contains printable ASCII or UTF-8 text characters
    const sample = buffer.slice(0, Math.min(buffer.length, 512));
    for (let i = 0; i < sample.length; i++) {
      const byte = sample[i];
      // Allow tab, newline, carriage return, and normal printable range
      if (byte !== 0x09 && byte !== 0x0a && byte !== 0x0d && (byte < 0x20 || byte > 0x7e)) {
        // High UTF-8 bytes are allowed, but reject null bytes
        if (byte === 0x00) return false;
      }
    }
    return true;
  }

  if (normalizedExt === 'svg') {
    const textHeader = buffer.slice(0, Math.min(buffer.length, 512)).toString('utf8').trim();
    return textHeader.includes('<svg') || textHeader.includes('<?xml');
  }

  const magicSignatures = MAGIC_NUMBERS[normalizedExt];
  if (!magicSignatures || magicSignatures.length === 0) {
    // If no explicit magic number signature exists for extension, pass validation
    return true;
  }

  return magicSignatures.some((signature) => {
    if (buffer.length < signature.length) return false;
    return signature.every((byte, index) => buffer[index] === byte);
  });
}

/**
 * Main security validation pipeline for uploaded files.
 */
export function validateFile(
  fileOrBuffer: Buffer | { originalname: string; mimetype: string; size: number; buffer?: Buffer },
  options?: FileValidationOptions
): FileValidationResult {
  const allowedExtensions = options?.allowedExtensions || ALLOWED_EXTENSIONS;
  const rejectDoubleExt = options?.rejectDoubleExtensions ?? true;
  const checkMagic = options?.checkMagicNumbers ?? true;

  let originalName = '';
  let mimeType = '';
  let sizeBytes = 0;
  let buffer: Buffer | undefined;

  if (Buffer.isBuffer(fileOrBuffer)) {
    buffer = fileOrBuffer;
    sizeBytes = buffer.length;
  } else {
    originalName = fileOrBuffer.originalname || '';
    mimeType = fileOrBuffer.mimetype || '';
    sizeBytes = fileOrBuffer.size || 0;
    buffer = fileOrBuffer.buffer;
  }

  // 1. File Size Validation
  const sizeValidation = validateFileSize(sizeBytes, options?.maxSizeBytes);
  if (!sizeValidation.isValid) {
    return { isValid: false, error: sizeValidation.error };
  }

  // 2. Reject Path Traversal
  if (originalName && hasPathTraversal(originalName)) {
    return {
      isValid: false,
      error: 'Security Error: Path traversal signature detected in filename',
    };
  }

  // 3. Reject Hidden Files
  if (originalName && isHiddenFile(originalName)) {
    return {
      isValid: false,
      error: 'Security Error: Hidden files (starting with .) are prohibited',
    };
  }

  // 4. Extract and check Extension
  const extension = getFileExtension(originalName) as SupportedFileType;
  if (!extension) {
    return {
      isValid: false,
      error: 'Security Error: File must have a valid file extension',
    };
  }

  // 5. Reject Executable Extensions
  if (EXECUTABLE_EXTENSIONS.has(extension)) {
    return {
      isValid: false,
      error: `Security Error: Executable extension .${extension} is strictly forbidden`,
    };
  }

  // 6. Validate Allowed Extension Whitelist
  if (!allowedExtensions.includes(extension)) {
    return {
      isValid: false,
      error: `Unsupported file extension .${extension}. Allowed formats: ${allowedExtensions.join(', ')}`,
    };
  }

  // 7. Reject Double Extensions
  if (rejectDoubleExt && originalName && hasDoubleExtension(originalName)) {
    return {
      isValid: false,
      error: 'Security Error: Files with double extensions are prohibited',
    };
  }

  // 8. Validate Allowed MIME Type
  if (mimeType && !isValidMimeType(mimeType, options?.allowedMimeTypes)) {
    return {
      isValid: false,
      error: `Security Error: Unknown or unauthorized MIME type '${mimeType}'`,
    };
  }

  // 9. Magic Number Binary Check
  if (checkMagic && buffer) {
    const isMagicValid = validateMagicNumber(buffer, extension);
    if (!isMagicValid) {
      return {
        isValid: false,
        error: `Security Error: File content magic numbers do not match extension .${extension}`,
      };
    }
  }

  // Sanitized output
  const sanitizedName = sanitizeFileName(originalName);

  return {
    isValid: true,
    sanitizedName,
    mimeType: mimeType || undefined,
    extension,
    sizeBytes,
  };
}
