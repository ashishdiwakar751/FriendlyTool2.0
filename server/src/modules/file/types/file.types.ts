import { Request } from 'express';

/**
 * Supported file extension types for FriendlyTool upload foundation.
 */
export type SupportedFileType =
  | 'pdf'
  | 'png'
  | 'jpg'
  | 'jpeg'
  | 'webp'
  | 'gif'
  | 'bmp'
  | 'tiff'
  | 'svg'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'txt';

/**
 * Supported MIME types mapping to the supported file extensions.
 */
export type SupportedMimeType =
  | 'application/pdf'
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/gif'
  | 'image/bmp'
  | 'image/tiff'
  | 'image/svg+xml'
  | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  | 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  | 'text/plain';

/**
 * Options for configuring file validation rules.
 */
export interface FileValidationOptions {
  /** Maximum file size allowed in bytes. Defaults to 100MB (104,857,600 bytes) */
  maxSizeBytes?: number;
  /** Custom whitelist of allowed file extensions */
  allowedExtensions?: SupportedFileType[];
  /** Custom whitelist of allowed MIME types */
  allowedMimeTypes?: SupportedMimeType[];
  /** Whether to perform magic number binary signature checking */
  checkMagicNumbers?: boolean;
  /** Whether to reject double extension files (e.g. file.pdf.exe) */
  rejectDoubleExtensions?: boolean;
}

/**
 * Structured validation result returned by validation functions.
 */
export interface FileValidationResult {
  isValid: boolean;
  error?: string;
  sanitizedName?: string;
  mimeType?: string;
  extension?: SupportedFileType;
  sizeBytes?: number;
}

/**
 * Supported storage drivers for Multer configuration.
 */
export enum StorageDriverType {
  MEMORY = 'MEMORY',
  DISK = 'DISK',
  CLOUDINARY = 'CLOUDINARY',
}

/**
 * Options for generating upload destination paths.
 */
export interface UploadPathOptions {
  /** Base root directory for file uploads */
  baseDir?: string;
  /** Optional sub-directory (e.g., 'temp', 'documents', 'images') */
  subDir?: string;
  /** Optional user identifier directory isolation */
  userId?: string;
  /** Whether to append current date/month as subfolder structure */
  appendDateFolder?: boolean;
}

/**
 * File metadata abstraction supporting local and future Cloudinary storage.
 */
export interface FileMetadata {
  originalName: string;
  sanitizedName: string;
  storedName: string;
  extension: SupportedFileType;
  mimeType: SupportedMimeType;
  sizeBytes: number;
  hash: string;
  storageDriver: StorageDriverType;
  path?: string;
  url?: string;
  cloudinaryId?: string;
  createdAt: Date;
}
