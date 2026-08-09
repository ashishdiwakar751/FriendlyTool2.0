import { Readable } from 'stream';

/**
 * Supported Storage Providers
 */
export enum StorageType {
  LOCAL = 'local',
  CLOUDINARY = 'cloudinary',
  S3 = 's3',
  GCS = 'gcs',
}

/**
 * File input interface representing a file to be stored
 */
export interface StorageFile {
  buffer?: Buffer;
  stream?: Readable;
  filePath?: string;
  originalName?: string;
  mimeType?: string;
  size?: number;
  filename?: string;
}

/**
 * Options for file upload operations
 */
export interface UploadOptions {
  /** Target directory path or namespace within the storage provider */
  path?: string;
  /** Custom filename or key to save the file as */
  filename?: string;
  /** Custom MIME type (overrides inferred type) */
  mimeType?: string;
  /** Overwrite file if it already exists (default: true) */
  overwrite?: boolean;
  /** Access visibility */
  visibility?: 'public' | 'private';
  /** Arbitrary key-value metadata tags */
  metadata?: Record<string, string>;
  /** Provider-specific upload options for Cloudinary */
  cloudinaryOptions?: Record<string, any>;
  /** Provider-specific upload options for AWS S3 */
  s3Options?: Record<string, any>;
  /** Provider-specific upload options for Google Cloud Storage */
  gcsOptions?: Record<string, any>;
}

/**
 * Unified response returned after successful file upload, copy, or move
 */
export interface StorageResult {
  /** Relative path or cloud public ID / key identifying the file */
  key: string;
  /** Accessible URL for the stored file */
  url: string;
  /** Storage provider used for storing the file */
  provider: StorageType;
  /** File size in bytes */
  size: number;
  /** MIME content type of the file */
  mimeType: string;
  /** Original uploaded filename if available */
  originalName?: string;
  /** Stored filename */
  filename: string;
  /** Entity tag or hash if provided by storage driver */
  etag?: string;
  /** Additional metadata attached to the file */
  metadata?: Record<string, any>;
  /** Raw response object from underlying provider */
  providerResponse?: any;
  // Backward compatibility (legacy modules)
storedName?: string;
publicUrl?: string;
path?: string;
bucket?: string;
type?: StorageType;

}

/**
 * Options for URL generation
 */
export interface UrlOptions {
  /** Expiration time in seconds for temporary or signed URLs */
  expiresIn?: number;
  /** Image transformation parameters (e.g. width, height, crop, format) */
  transformation?: Record<string, any>;
  /** Prompt download response header if true or filename string */
  download?: boolean | string;
  /** Force HTTPS scheme */
  secure?: boolean;
}

/**
 * Unified File Metadata representation
 */
export interface FileMetadata {
  /** Unique key or relative path */
  key: string;
  /** Size in bytes */
  size: number;
  /** MIME type */
  mimeType: string;
  /** Date when file was created */
  createdAt?: Date;
  /** Date when file was last modified */
  updatedAt?: Date;
  /** Entity tag / hash */
  etag?: string;
  /** Storage provider */
  provider: StorageType;
  /** Raw provider-specific metadata object */
  raw?: any;
}

/**
 * Local Storage Configuration
 */
export interface LocalStorageConfig {
  /** Absolute or workspace-relative path for file storage root */
  uploadDir?: string;
  /** Path for temporary files processing */
  tempDir?: string;
  /** Base URL prefix for serving local static files (e.g., http://localhost:5000/uploads) */
  baseUrl?: string;
}

/**
 * Cloudinary Storage Configuration
 */
export interface CloudinaryStorageConfig {
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
  folder?: string;
  secure?: boolean;
}

/**
 * AWS S3 Storage Configuration (for future implementation)
 */
export interface S3StorageConfig {
  bucket?: string;
  region?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  endpoint?: string;
}

/**
 * Google Cloud Storage Configuration (for future implementation)
 */
export interface GCSStorageConfig {
  bucket?: string;
  projectId?: string;
  keyFilename?: string;
}

/**
 * Main Storage Engine Configuration
 */
export interface StorageConfig {
  /** Default active storage provider */
  defaultProvider: StorageType;
  /** Local storage driver config */
  local?: LocalStorageConfig;
  /** Cloudinary driver config */
  cloudinary?: CloudinaryStorageConfig;
  /** AWS S3 driver config */
  s3?: S3StorageConfig;
  /** GCS driver config */
  gcs?: GCSStorageConfig;
}
