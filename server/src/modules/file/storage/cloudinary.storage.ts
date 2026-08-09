import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import * as fs from 'fs';
import http from 'http';
import https from 'https';
import { Readable } from 'stream';
import { IStorageProvider } from './storage.interface.js';
import {
  CloudinaryStorageConfig,
  FileMetadata,
  StorageFile,
  StorageResult,
  StorageType,
  UploadOptions,
  UrlOptions,
} from './storage.types.js';

/**
 * Production-ready Cloudinary Storage Provider
 */
export class CloudinaryStorageProvider implements IStorageProvider {
  public readonly providerType = StorageType.CLOUDINARY;
  public readonly type = StorageType.CLOUDINARY;

  private readonly defaultFolder: string;

  constructor(config?: CloudinaryStorageConfig) {
    const cloudName = config?.cloudName || process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = config?.apiKey || process.env.CLOUDINARY_API_KEY;
    const apiSecret = config?.apiSecret || process.env.CLOUDINARY_API_SECRET;
    this.defaultFolder = config?.folder || process.env.CLOUDINARY_FOLDER || 'friendlytool';

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: config?.secure ?? true,
      });
    }
  }

  /**
   * Upload file to Cloudinary cloud storage
   */
  public async upload(file: StorageFile, options: UploadOptions = {}): Promise<StorageResult> {
    const folder = options.path ? `${this.defaultFolder}/${options.path}` : this.defaultFolder;
    const uploadOptions: Record<string, any> = {
      folder: folder.replace(/\/+/g, '/').replace(/\/$/, ''),
      overwrite: options.overwrite ?? true,
      resource_type: 'auto',
      ...options.cloudinaryOptions,
    };

    if (options.filename) {
      uploadOptions.public_id = options.filename.replace(/\.[^/.]+$/, '');
    }

    let response: UploadApiResponse;

    if (file.buffer) {
      response = await this.uploadFromBuffer(file.buffer, uploadOptions);
    } else if (file.stream) {
      response = await this.uploadFromStream(file.stream, uploadOptions);
    } else if (file.filePath) {
      response = await cloudinary.uploader.upload(file.filePath, uploadOptions);
    } else {
      throw new Error('StorageFile must contain buffer, stream, or filePath.');
    }

    return {
      key: response.public_id,
      url: response.secure_url || response.url,
      provider: StorageType.CLOUDINARY,
      size: response.bytes,
      mimeType: options.mimeType || file.mimeType || `${response.resource_type}/${response.format}`,
      originalName: file.originalName,
      filename: `${response.public_id}.${response.format || ''}`,
      etag: response.etag,
      metadata: options.metadata,
      providerResponse: response,
    };
  }

  /**
   * Delete asset from Cloudinary
   */
  public async delete(filePathOrKey: string): Promise<boolean> {
    try {
      const result = await cloudinary.uploader.destroy(filePathOrKey, { invalidate: true });
      return result.result === 'ok' || result.result === 'not_found';
    } catch {
      return false;
    }
  }

  /**
   * Check if resource exists in Cloudinary
   */
  public async exists(filePathOrKey: string): Promise<boolean> {
    try {
      await cloudinary.api.resource(filePathOrKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate Cloudinary asset URL with optional transformations
   */
  public async getUrl(filePathOrKey: string, options?: UrlOptions): Promise<string> {
    return cloudinary.url(filePathOrKey, {
      secure: options?.secure ?? true,
      transformation: options?.transformation,
      flags: options?.download ? 'attachment' : undefined,
    });
  }

  /**
   * Fetch readable stream from Cloudinary remote asset URL
   */
  public async getStream(filePathOrKey: string): Promise<Readable> {
    const url = await this.getUrl(filePathOrKey);
    return new Promise((resolve, reject) => {
      const client = url.startsWith('https') ? https : http;
      client.get(url, (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          reject(new Error(`Failed to fetch stream from Cloudinary: HTTP ${res.statusCode}`));
        } else {
          resolve(res as unknown as Readable);
        }
      }).on('error', reject);
    });
  }

  /**
   * Move / Rename resource in Cloudinary
   */
  public async move(sourcePath: string, destinationPath: string): Promise<StorageResult> {
    const response = await cloudinary.uploader.rename(sourcePath, destinationPath, {
      overwrite: true,
      invalidate: true,
    });

    return {
      key: response.public_id,
      url: response.secure_url || response.url,
      provider: StorageType.CLOUDINARY,
      size: response.bytes,
      mimeType: `${response.resource_type}/${response.format}`,
      filename: `${response.public_id}.${response.format || ''}`,
      etag: response.etag,
      providerResponse: response,
    };
  }

  /**
   * Copy resource in Cloudinary by uploading from existing resource URL
   */
  public async copy(sourcePath: string, destinationPath: string): Promise<StorageResult> {
    const sourceResource = await cloudinary.api.resource(sourcePath);
    const response = await cloudinary.uploader.upload(sourceResource.secure_url, {
      public_id: destinationPath,
      overwrite: true,
    });

    return {
      key: response.public_id,
      url: response.secure_url || response.url,
      provider: StorageType.CLOUDINARY,
      size: response.bytes,
      mimeType: `${response.resource_type}/${response.format}`,
      filename: `${response.public_id}.${response.format || ''}`,
      etag: response.etag,
      providerResponse: response,
    };
  }

  /**
   * Get resource metadata from Cloudinary
   */
  public async getMetadata(filePathOrKey: string): Promise<FileMetadata> {
    const resource = await cloudinary.api.resource(filePathOrKey);

    return {
      key: resource.public_id,
      size: resource.bytes,
      mimeType: `${resource.resource_type}/${resource.format}`,
      createdAt: new Date(resource.created_at),
      updatedAt: resource.last_updated ? new Date(resource.last_updated.updated_at) : new Date(resource.created_at),
      etag: resource.etag,
      provider: StorageType.CLOUDINARY,
      raw: resource,
    };
  }

  /**
   * Cleanup local temp file if used during Cloudinary processing
   */
  public async cleanupTemp(tempPath: string): Promise<boolean> {
    try {
      if (fs.existsSync(tempPath)) {
        await fs.promises.unlink(tempPath);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
 * Backward compatibility for old services
 */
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
  return cloudinary.url(key, {
    secure: true,
  });
}

  // --- Helper Stream Methods ---

  private uploadFromBuffer(buffer: Buffer, options: Record<string, any>): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
        if (error || !result) {
          return reject(error || new Error('Cloudinary upload stream failed.'));
        }
        resolve(result);
      });
      uploadStream.end(buffer);
    });
  }

  private uploadFromStream(stream: Readable, options: Record<string, any>): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
        if (error || !result) {
          return reject(error || new Error('Cloudinary upload stream failed.'));
        }
        resolve(result);
      });
      stream.pipe(uploadStream);
    });
  }
}
