import { Request } from 'express';
import multer, { FileFilterCallback, StorageEngine } from 'multer';
import { MAX_FILE_SIZE_BYTES } from '../constants/upload.constants.js';
import { FileValidationOptions } from '../types/file.types.js';
import { generateUuidFileName } from './file-name.util.js';
import { validateFile } from './file-validator.util.js';
import { ensureDirectoryExistsSync } from './upload-path.util.js';

/**
 * Creates a reusable Multer FileFilter callback that performs comprehensive security validation.
 */
export function createFileFilter(options?: FileValidationOptions) {
  return (req: Request, file: Express.Multer.File, callback: FileFilterCallback) => {
    const validationResult = validateFile(
      {
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size || 1, // file.size is undefined during Multer fileFilter callback before streaming
        buffer: file.buffer,
      },
      options
    );

    if (!validationResult.isValid) {
      return callback(new Error(validationResult.error || 'File validation failed'));
    }

    callback(null, true);
  };
}

/**
 * Configures and returns a Multer instance using Memory Storage (for buffered in-memory handling).
 */
export function createMemoryMulter(options?: FileValidationOptions): multer.Multer {
  const maxSizeBytes = options?.maxSizeBytes || MAX_FILE_SIZE_BYTES;

  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxSizeBytes,
    },
    fileFilter: createFileFilter(options),
  });
}

/**
 * Configures and returns a Multer instance using Disk Storage (for local temp/persistent uploads).
 */
export function createDiskMulter(
  destinationDir: string,
  options?: FileValidationOptions
): multer.Multer {
  const maxSizeBytes = options?.maxSizeBytes || MAX_FILE_SIZE_BYTES;

  // Ensure target upload directory exists
  ensureDirectoryExistsSync(destinationDir);

  const storage: StorageEngine = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, destinationDir);
    },
    filename: (req, file, cb) => {
      const secureFileName = generateUuidFileName(file.originalname);
      cb(null, secureFileName);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: maxSizeBytes,
    },
    fileFilter: createFileFilter(options),
  });
}
