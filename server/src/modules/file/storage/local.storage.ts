import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { IStorageProvider } from './storage.interface.js';
import {
  FileMetadata,
  LocalStorageConfig,
  StorageFile,
  StorageResult,
  StorageType,
  UploadOptions,
  UrlOptions,
} from './storage.types.js';

/**
 * Production-ready Local File System Storage Provider
 */
export class LocalStorageProvider implements IStorageProvider {
  public readonly providerType = StorageType.LOCAL;
  public readonly type = StorageType.LOCAL;

  private readonly uploadDir: string;
  private readonly tempDir: string;
  private readonly baseUrl: string;

  constructor(config?: LocalStorageConfig) {
    this.uploadDir = path.resolve(
      config?.uploadDir || process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), 'uploads')
    );
    this.tempDir = path.resolve(
      config?.tempDir || process.env.LOCAL_TEMP_DIR || path.join(process.cwd(), 'temp')
    );
    this.baseUrl = (config?.baseUrl || process.env.LOCAL_BASE_URL || '/uploads').replace(/\/$/, '');

    this.ensureDirectoryExists(this.uploadDir);
    this.ensureDirectoryExists(this.tempDir);
  }

  /**
   * Upload file to local storage directory
   */
  public async upload(file: any, options: any = {}): Promise<StorageResult> {
    let storageFile: StorageFile;
    let uploadOptions: UploadOptions = {};

    if (Buffer.isBuffer(file)) {
      const filenameOpt = typeof options === 'string' ? options : options?.filename;
      storageFile = {
        buffer: file,
        originalName: filenameOpt || `file_${Date.now()}`,
        mimeType: typeof options === 'object' ? options?.mimeType : undefined,
      };
      uploadOptions = typeof options === 'string' ? { filename: options } : (options || {});
    } else {
      storageFile = file || {};
      uploadOptions = typeof options === 'string' ? { filename: options } : (options || {});
    }

    const filename = this.generateFilename(storageFile, uploadOptions);
    const relativePath = uploadOptions.path ? path.join(uploadOptions.path, filename) : filename;
    const targetPath = this.resolvePath(relativePath);

    await this.ensureDirectoryExists(path.dirname(targetPath));

    if (storageFile.buffer) {
      await fs.promises.writeFile(targetPath, storageFile.buffer);
    } else if (storageFile.stream) {
      const writeStream = fs.createWriteStream(targetPath);
      await pipeline(storageFile.stream, writeStream);
    } else if (storageFile.filePath) {
      await fs.promises.copyFile(storageFile.filePath, targetPath);
    } else {
      throw new Error('StorageFile must contain buffer, stream, or filePath.');
    }

    const stat = await fs.promises.stat(targetPath);
    const mimeType = uploadOptions.mimeType || storageFile.mimeType || this.inferMimeType(targetPath);

    return {
      key: this.normalizeKey(relativePath),
      storedName: filename,
      url: await this.getUrl(relativePath),
      provider: StorageType.LOCAL,
      size: stat.size,
      mimeType,
      originalName: storageFile.originalName || filename,
      filename,
      metadata: uploadOptions.metadata,
    };
  }

  /**
   * Delete a file from local storage
   */
  public async delete(filePathOrKey: string): Promise<boolean> {
    try {
      const resolved = this.resolvePath(filePathOrKey);
      const fileExists = await this.exists(filePathOrKey);
      if (!fileExists) {
        return true;
      }
      await fs.promises.unlink(resolved);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if file exists on disk
   */
  public async exists(filePathOrKey: string): Promise<boolean> {
    try {
      const resolved = this.resolvePath(filePathOrKey);
      await fs.promises.access(resolved, fs.constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get relative or absolute base URL for serving local file
   */
  public async getUrl(filePathOrKey: string, options?: UrlOptions): Promise<string> {
    const key = this.normalizeKey(filePathOrKey);
    const cleanKey = key.startsWith('/') ? key.substring(1) : key;
    let url = `${this.baseUrl}/${cleanKey}`;

    if (options?.download) {
      const downloadName = typeof options.download === 'string' ? options.download : path.basename(filePathOrKey);
      url += `?download=${encodeURIComponent(downloadName)}`;
    }

    return url;
  }

  /**
   * Get readable stream for local file
   */
  public async getStream(filePathOrKey: string): Promise<Readable> {
    const resolved = this.resolvePath(filePathOrKey);
    if (!fs.existsSync(resolved)) {
      throw new Error(`File not found at path "${filePathOrKey}"`);
    }
    return fs.createReadStream(resolved);
  }

  /**
   * Move or rename file on disk
   */
  public async move(sourcePath: string, destinationPath: string): Promise<StorageResult> {
    const srcResolved = this.resolvePath(sourcePath);
    const destResolved = this.resolvePath(destinationPath);

    await this.ensureDirectoryExists(path.dirname(destResolved));

    try {
      await fs.promises.rename(srcResolved, destResolved);
    } catch {
      // Fallback across different mounts/devices
      await fs.promises.copyFile(srcResolved, destResolved);
      await fs.promises.unlink(srcResolved);
    }

    return this.getStorageResultFromPath(destinationPath, destResolved);
  }

  /**
   * Copy file on disk
   */
  public async copy(sourcePath: string, destinationPath: string): Promise<StorageResult> {
    const srcResolved = this.resolvePath(sourcePath);
    const destResolved = this.resolvePath(destinationPath);

    await this.ensureDirectoryExists(path.dirname(destResolved));
    await fs.promises.copyFile(srcResolved, destResolved);

    return this.getStorageResultFromPath(destinationPath, destResolved);
  }

  /**
   * Get file metadata from disk
   */
  public async getMetadata(filePathOrKey: string): Promise<FileMetadata> {
    const resolved = this.resolvePath(filePathOrKey);
    const stat = await fs.promises.stat(resolved);

    return {
      key: this.normalizeKey(filePathOrKey),
      size: stat.size,
      mimeType: this.inferMimeType(resolved),
      createdAt: stat.birthtime,
      updatedAt: stat.mtime,
      provider: StorageType.LOCAL,
      raw: stat,
    };
  }

  /**
   * Cleanup temporary file or directory
   */
  public async cleanupTemp(tempPath: string): Promise<boolean> {
    try {
      const resolved = path.isAbsolute(tempPath)
        ? tempPath
        : path.resolve(this.tempDir, tempPath);

      const stat = await fs.promises.stat(resolved);
      if (stat.isDirectory()) {
        await fs.promises.rm(resolved, { recursive: true, force: true });
      } else {
        await fs.promises.unlink(resolved);
      }
      return true;
    } catch {
      return false;
    }
  }

  public async saveFile(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<StorageResult> {
  return this.upload(
    {
      buffer,
      filename,
      originalName: filename,
      mimeType,
    },
    {
      filename,
      mimeType,
    }
  );
  }
  /**
 * Legacy compatibility method
 */
public generatePublicUrl(key: string): string {
  return `${this.baseUrl}/${key.replace(/^\/+/, '')}`;
}

  // --- Helper Methods ---

  private resolvePath(relativePathOrKey: string): string {
    const normalized = path.normalize(relativePathOrKey).replace(/^(\.\.[\/\\])+/, '');
    const absolute = path.resolve(this.uploadDir, normalized);

    // Prevent path traversal outside root upload directory
    if (!absolute.startsWith(this.uploadDir)) {
      throw new Error(`Access Denied: Path "${relativePathOrKey}" is outside storage root.`);
    }

    return absolute;
  }

  private normalizeKey(filePathOrKey: string): string {
    return filePathOrKey.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  private generateFilename(file: StorageFile, options: UploadOptions): string {
    if (options.filename) {
      return options.filename;
    }
    if (file.filename) {
      return file.filename;
    }
    if (file.originalName) {
      const ext = path.extname(file.originalName);
      const name = path.basename(file.originalName, ext);
      const sanitizeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
      return `${sanitizeName}_${Date.now()}${ext}`;
    }
    return `file_${Date.now()}`;
  }

  private inferMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.pdf': 'application/pdf',
      '.json': 'application/json',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
      '.zip': 'application/zip',
      '.mp4': 'video/mp4',
      '.mp3': 'audio/mpeg',
    };
    return mimeMap[ext] || 'application/octet-stream';
  }

  private async getStorageResultFromPath(key: string, resolvedPath: string): Promise<StorageResult> {
    const stat = await fs.promises.stat(resolvedPath);
    const filename = path.basename(resolvedPath);

    return {
      key: this.normalizeKey(key),
      url: await this.getUrl(key),
      provider: StorageType.LOCAL,
      size: stat.size,
      mimeType: this.inferMimeType(resolvedPath),
      filename,
    };
  }
}
