/**
 * Download Engine - Core Download Service
 * Manages secure file authorization, signed token validation, HTTP range streaming, and download metrics.
 */

import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { File as FileModel } from '../../../models/file.model.js';
import { History } from '../../../models/history.model.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import {
  IDownloadService,
  IDownloadTokenService,
  IDownloadAuditLogger,
} from './download.interface.js';
import { DownloadFactory } from './download.factory.js';
import {
  SignedUrlOptions,
  DownloadTokenPayload,
  DownloadStreamResult,
  ByteRange,
  ContentDispositionType,
  DownloadError,
  DownloadErrorCode,
} from './download.types.js';

export class DownloadService implements IDownloadService {
  private static instance: DownloadService;
  private readonly tokenService: IDownloadTokenService;
  private readonly auditLogger: IDownloadAuditLogger;

  constructor(
    tokenService?: IDownloadTokenService,
    auditLogger?: IDownloadAuditLogger,
  ) {
    this.tokenService = tokenService || DownloadFactory.createTokenService();
    this.auditLogger = auditLogger || DownloadFactory.createAuditLogger();
  }

  public static getInstance(): DownloadService {
    if (!DownloadService.instance) {
      DownloadService.instance = new DownloadService();
    }
    return DownloadService.instance;
  }

  /**
   * Validate user ownership or authorization to download a file
   */
  public async authorizeDownload(
    fileId: string,
    userId?: string,
  ): Promise<boolean> {
    const fileDoc = await FileModel.findOne({ _id: fileId, isDeleted: false });
    if (!fileDoc) {
      throw new DownloadError(
        `File with ID "${fileId}" not found.`,
        DownloadErrorCode.FILE_NOT_FOUND,
      );
    }

    // Check if file belongs to user or is marked as public
    const isOwner = userId && fileDoc.userId?.toString() === userId;
    const isPublic = (fileDoc as unknown as Record<string, unknown>).isPublic === true;

    if (!isOwner && !isPublic) {
      throw new DownloadError(
        'Unauthorized file download attempt.',
        DownloadErrorCode.UNAUTHORIZED,
      );
    }

    return true;
  }

  /**
   * Generate an HMAC signed download token
   */
  public async generateDownloadToken(
    optionsOrFileId: SignedUrlOptions | string,
    userId?: string,
    expiresIn?: number,
  ): Promise<string> {
    if (typeof optionsOrFileId === 'string') {
      return this.tokenService.generateToken({
        fileId: optionsOrFileId,
        userId,
        expiresIn: expiresIn || 3600,
      });
    }
    await this.authorizeDownload(optionsOrFileId.fileId, optionsOrFileId.userId);
    return this.tokenService.generateToken(optionsOrFileId);
  }

  public generateToken(
    fileIdOrOptions: string | SignedUrlOptions,
    expiresInOrUserId?: number | string,
  ): string {
    if (typeof fileIdOrOptions === 'object') {
      return this.tokenService.generateToken(fileIdOrOptions);
    }
    const userId = typeof expiresInOrUserId === 'string' ? expiresInOrUserId : undefined;
    const expiresIn = typeof expiresInOrUserId === 'number' ? expiresInOrUserId : 3600;
    return this.tokenService.generateToken({ fileId: fileIdOrOptions, userId, expiresIn });
  }

  public createDownloadToken(optionsOrFileId: any, expiresIn?: number): string {
    if (typeof optionsOrFileId === 'string') {
      return this.generateToken(optionsOrFileId, expiresIn);
    }
    return this.tokenService.generateToken(optionsOrFileId);
  }

  public async createDownloadRecord(data: any): Promise<any> {
    return { id: data?.fileId || 'record_id', ...data };
  }

  public generateSignedToken(options: any): any {
    const token = this.createDownloadToken(options);
    return { token, expiresAt: new Date(Date.now() + 3600 * 1000) };
  }

  public async getDownloadLink(fileId: string, options?: any): Promise<{ url: string }> {
    const token = await this.generateDownloadToken(fileId, options?.userId);
    return { url: `/api/v1/download/token/${token}` };
  }

  /**
   * Generate a full signed download URL
   */
  public async generateSignedUrl(
    baseUrl: string,
    options: SignedUrlOptions,
  ): Promise<string> {
    const token = await this.generateDownloadToken(options);
    const url = new URL(baseUrl);
    url.searchParams.set('token', token);
    return url.toString();
  }

  /**
   * Verify and consume a download token (invalidates one-time tokens)
   */
  public async verifyAndConsumeToken(
    token: string,
  ): Promise<DownloadTokenPayload> {
    const payload = this.tokenService.verifyToken(token);

    if (payload.isOneTime) {
      await this.tokenService.invalidateToken(payload.nonce);
    }

    return payload;
  }

  /**
   * Prepare readable stream (supports 200 Full and 206 Partial Content Range Requests)
   */
  public async prepareDownloadStream(
    fileIdOrToken: string,
    userId?: string,
    rangeHeader?: string,
    disposition?: ContentDispositionType,
    ipAddress?: string,
  ): Promise<DownloadStreamResult> {
    let targetFileId = fileIdOrToken;
    let tokenPayload: DownloadTokenPayload | undefined;

    // Check if input is a signed token
    if (fileIdOrToken.includes('.')) {
      tokenPayload = await this.verifyAndConsumeToken(fileIdOrToken);
      targetFileId = tokenPayload.fileId;
    } else {
      await this.authorizeDownload(targetFileId, userId);
    }

    const fileDoc = await FileModel.findOne({
      _id: targetFileId,
      isDeleted: false,
    });
    if (!fileDoc) {
      throw new DownloadError(
        `File with ID "${targetFileId}" not found.`,
        DownloadErrorCode.FILE_NOT_FOUND,
      );
    }

    const sanitizedPath = DownloadFactory.sanitizePath(fileDoc.storedName);
    const fileSize = fileDoc.size;
    const filename = fileDoc.originalName;
    const mimeType = fileDoc.mimeType;

    const dispositionType =
      disposition ||
      tokenPayload?.disposition ||
      ContentDispositionType.ATTACHMENT;

    const contentDispositionHeader = DownloadFactory.buildContentDisposition(
      filename,
      dispositionType,
    );

    let stream: Readable;
    let statusCode: 200 | 206 = 200;
    const headers: Record<string, string | number> = {
      'Content-Type': mimeType,
      'Content-Disposition': contentDispositionHeader,
      'Accept-Ranges': 'bytes',
    };

    let byteRange: ByteRange | undefined;

    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      byteRange = this.parseByteRange(rangeHeader, fileSize);
      if (byteRange) {
        statusCode = 206;
        const chunkLength = byteRange.end - byteRange.start + 1;

        headers['Content-Range'] =
          `bytes ${byteRange.start}-${byteRange.end}/${fileSize}`;
        headers['Content-Length'] = chunkLength;

        // Obtain range stream from local filesystem or storage provider
        if (fs.existsSync(sanitizedPath)) {
          stream = fs.createReadStream(sanitizedPath, {
            start: byteRange.start,
            end: byteRange.end,
          });
        } else {
          // Storage provider fallback stream
          const provider = StorageFactory.getStorageProvider();
          const fullStream = await provider.getStream(fileDoc.storedName);
          stream = this.sliceStream(
            fullStream,
            byteRange.start,
            byteRange.end,
          );
        }
      } else {
        headers['Content-Length'] = fileSize;
        stream = await this.getFullStream(sanitizedPath, fileDoc.storedName);
      }
    } else {
      headers['Content-Length'] = fileSize;
      stream = await this.getFullStream(sanitizedPath, fileDoc.storedName);
    }

    // Increment download count and write audit logs asynchronously
    this.incrementDownloadCounter(targetFileId).catch((err) => {
      console.error(
        `[DownloadService] Failed to increment download count for file ${targetFileId}:`,
        err,
      );
    });

    const bytesDownloaded = byteRange
      ? byteRange.end - byteRange.start + 1
      : fileSize;
    this.auditLogger.logDownload(targetFileId, userId || tokenPayload?.userId, ipAddress, {
      fileId: targetFileId,
      userId: userId || tokenPayload?.userId,
      bytesDownloaded,
      durationMs: 0,
      isPartial: statusCode === 206,
      timestamp: new Date(),
    });

    return {
      stream,
      statusCode,
      headers,
      range: byteRange,
      fileId: targetFileId,
      filename,
      mimeType,
      size: fileSize,
    };
  }

  /**
   * Increment file download counter in database
   */
  public async incrementDownloadCounter(fileId: string): Promise<number> {
    const updated = await History.findOneAndUpdate(
      { fileId, isDeleted: false },
      { $inc: { downloadCount: 1 } },
      { new: true },
    );
    return updated?.downloadCount || 0;
  }

  /**
   * Parse HTTP Byte Range
   */
  public parseByteRange(
    rangeHeader: string,
    fileSize: number,
  ): ByteRange | undefined {
    return DownloadFactory.parseByteRange(rangeHeader, fileSize);
  }

  private async getFullStream(
    filePath: string,
    storageKey: string,
  ): Promise<Readable> {
    if (fs.existsSync(filePath)) {
      return fs.createReadStream(filePath);
    }
    const provider = StorageFactory.getStorageProvider();
    return provider.getStream(storageKey);
  }

  private sliceStream(
    sourceStream: Readable,
    start: number,
    end: number,
  ): Readable {
    let bytesRead = 0;
    const sliced = new Readable({
      read() {},
    });

    sourceStream.on('data', (chunk: Buffer) => {
      const chunkStart = bytesRead;
      const chunkEnd = bytesRead + chunk.length - 1;
      bytesRead += chunk.length;

      if (chunkEnd < start || chunkStart > end) {
        return; // Chunk is completely outside target range
      }

      const sliceFrom = Math.max(0, start - chunkStart);
      const sliceTo = Math.min(chunk.length, end - chunkStart + 1);

      sliced.push(chunk.subarray(sliceFrom, sliceTo));
    });

    sourceStream.on('end', () => sliced.push(null));
    sourceStream.on('error', (err) => sliced.destroy(err));

    return sliced;
  }
}
