import { Readable } from 'stream';
import {
  FileMetadata,
  StorageFile,
  StorageResult,
  StorageType,
  UploadOptions,
  UrlOptions,
} from './storage.types.js';

/**
 * Unified interface contract for all storage engine drivers (Local, Cloudinary, S3, GCS)
 */
export interface IStorageProvider {
  /**
   * The identifier type of this storage provider
   */
  readonly providerType: StorageType;
  readonly type: StorageType;

  /**
   * Upload a file (Buffer, Stream, or File Path) to the storage destination
   * @param file Input file object containing buffer, stream, or file path
   * @param options Additional upload configuration options
   */
  upload(file: StorageFile, options?: UploadOptions): Promise<StorageResult>;
  saveFile(
  buffer: Buffer,
  filename: string,
  mimeType: string
  ): Promise<StorageResult>;

  /**
   * Delete a file from storage by relative path or key
   * @param filePathOrKey File key or relative path
   * @returns True if deletion was successful or file didn't exist, false on error
   */
  delete(filePathOrKey: string): Promise<boolean>;

  /**
   * Check if a file exists in storage
   * @param filePathOrKey File key or relative path
   */
  exists(filePathOrKey: string): Promise<boolean>;

  /**
   * Get accessible URL for a stored file
   * @param filePathOrKey File key or relative path
   * @param options Expiry, transformation, or download options
   */
  getUrl(filePathOrKey: string, options?: UrlOptions): Promise<string>;

  /**
   * Retrieve a readable stream for a stored file
   * @param filePathOrKey File key or relative path
   */
  getStream(filePathOrKey: string): Promise<Readable>;

  /**
   * Move / rename a file from source location to destination location
   * @param sourcePath Source file key or relative path
   * @param destinationPath Target file key or relative path
   */
  move(sourcePath: string, destinationPath: string): Promise<StorageResult>;

  /**
   * Copy a file from source location to destination location
   * @param sourcePath Source file key or relative path
   * @param destinationPath Target file key or relative path
   */
  copy(sourcePath: string, destinationPath: string): Promise<StorageResult>;

  /**
   * Retrieve file metadata (size, MIME type, dates, ETag, provider raw data)
   * @param filePathOrKey File key or relative path
   */
  getMetadata(filePathOrKey: string): Promise<FileMetadata>;

  /**
   * Clean up a temporary file or temporary workspace directory
   * @param tempPath Path to the local temporary file or folder to be removed
   */
  cleanupTemp(tempPath: string): Promise<boolean>;
  /**
 * Legacy compatibility methods
 */
saveFile?(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<StorageResult>;

generatePublicUrl?(key: string): Promise<string> | string;
}
