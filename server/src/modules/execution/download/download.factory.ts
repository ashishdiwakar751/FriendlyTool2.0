/**
 * Download Engine - Factory & Security Helper Utilities
 * Factory Pattern implementation for Token security, path sanitization, HTTP Range parsing, and header formatting.
 */

import { createHmac, randomBytes } from 'crypto';
import path from 'path';
import {
  IDownloadTokenService,
  IDownloadAuditLogger,
} from './download.interface.js';
import {
  DownloadTokenPayload,
  SignedUrlOptions,
  ByteRange,
  ContentDispositionType,
  DownloadError,
  DownloadErrorCode,
  DownloadMetrics,
} from './download.types.js';
import { ActivityLog } from '../../../models/activityLog.model.js';
import { History } from '../../../models/history.model.js';

export class DownloadTokenService implements IDownloadTokenService {
  private readonly secretKey: string;
  private readonly invalidatedNonces: Set<string> = new Set();

  constructor(secretKey?: string) {
    this.secretKey =
      secretKey ||
      process.env.JWT_SECRET ||
      process.env.DOWNLOAD_SECRET ||
      'friendlytool_default_secure_download_secret_key_2026';
  }

  public generateToken(options: SignedUrlOptions): string {
    const expiresInSeconds = options.expiresInSeconds || 3600; // Default 1 hour
    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const nonce = randomBytes(16).toString('hex');

    const payload: DownloadTokenPayload = {
      fileId: options.fileId,
      userId: options.userId,
      isOneTime: options.isOneTime ?? false,
      expiresAt,
      nonce,
      disposition: options.disposition || ContentDispositionType.ATTACHMENT,
    };

    const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString(
      'base64url',
    );
    const signature = createHmac('sha256', this.secretKey)
      .update(payloadBase64)
      .digest('base64url');

    return `${payloadBase64}.${signature}`;
  }

  public verifyToken(token: string): DownloadTokenPayload {
    if (!token || !token.includes('.')) {
      throw new DownloadError(
        'Invalid download token format.',
        DownloadErrorCode.INVALID_TOKEN,
      );
    }

    const [payloadBase64, signature] = token.split('.');
    const expectedSignature = createHmac('sha256', this.secretKey)
      .update(payloadBase64)
      .digest('base64url');

    if (signature !== expectedSignature) {
      throw new DownloadError(
        'Invalid download token signature.',
        DownloadErrorCode.INVALID_TOKEN,
      );
    }

    let payload: DownloadTokenPayload;
    try {
      const decoded = Buffer.from(payloadBase64, 'base64url').toString('utf-8');
      payload = JSON.parse(decoded);
    } catch {
      throw new DownloadError(
        'Failed to parse token payload.',
        DownloadErrorCode.INVALID_TOKEN,
      );
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.expiresAt < now) {
      throw new DownloadError(
        'Download token has expired.',
        DownloadErrorCode.TOKEN_EXPIRED,
      );
    }

    if (this.invalidatedNonces.has(payload.nonce)) {
      throw new DownloadError(
        'One-time download token has already been used.',
        DownloadErrorCode.TOKEN_ALREADY_USED,
      );
    }

    return payload;
  }

  public async invalidateToken(nonce: string): Promise<boolean> {
    this.invalidatedNonces.add(nonce);
    return true;
  }

  public async isTokenInvalidated(nonce: string): Promise<boolean> {
    return this.invalidatedNonces.has(nonce);
  }
}

export class DownloadAuditLogger implements IDownloadAuditLogger {
  public async logDownload(
    fileId: string,
    userId?: string,
    ip?: string,
    metrics?: DownloadMetrics,
  ): Promise<void> {
    try {
      await ActivityLog.create({
        userId: userId || null,
        action: 'FILE_DOWNLOAD',
        ip: ip || '127.0.0.1',
        status: 'success',
        details: {
          fileId,
          bytesDownloaded: metrics?.bytesDownloaded,
          durationMs: metrics?.durationMs,
          isPartial: metrics?.isPartial,
        },
      });

      // Update download count on History entries referencing this fileId
      await History.updateMany(
        { fileId, isDeleted: false },
        { $inc: { downloadCount: 1 } },
      );
    } catch (error) {
      console.error(
        `[DownloadAuditLogger] Error logging download audit for file ${fileId}:`,
        error,
      );
    }
  }
}

export class DownloadFactory {
  public static createTokenService(
    secretKey?: string,
  ): IDownloadTokenService {
    return new DownloadTokenService(secretKey);
  }

  public static createAuditLogger(): IDownloadAuditLogger {
    return new DownloadAuditLogger();
  }

  /**
   * Prevents path traversal attacks (removes relative paths, null bytes, backslashes)
   */
  public static sanitizePath(targetPath: string): string {
    if (!targetPath) return '';

    // Check for null bytes
    if (targetPath.indexOf('\0') !== -1) {
      throw new DownloadError(
        'Path traversal attempt detected: Null byte injection.',
        DownloadErrorCode.PATH_TRAVERSAL_DETECTED,
      );
    }

    // Normalize path and remove leading relative components
    const normalized = path.normalize(targetPath).replace(/^(\.\.[\/\\])+/, '');
    if (normalized.includes('..')) {
      throw new DownloadError(
        'Path traversal attempt detected: Directory traversal sequence.',
        DownloadErrorCode.PATH_TRAVERSAL_DETECTED,
      );
    }

    return normalized;
  }

  /**
   * Parse HTTP Range header (e.g., "bytes=0-1023")
   */
  public static parseByteRange(
    rangeHeader: string,
    fileSize: number,
  ): ByteRange | undefined {
    if (!rangeHeader || !rangeHeader.startsWith('bytes=')) {
      return undefined;
    }

    const rangeMatch = rangeHeader.replace(/^bytes=/, '').trim();
    const parts = rangeMatch.split('-');

    if (parts.length !== 2) return undefined;

    let start = parseInt(parts[0], 10);
    let end = parseInt(parts[1], 10);

    if (isNaN(start) && isNaN(end)) return undefined;

    if (isNaN(start)) {
      // Range: bytes=-500 (last 500 bytes)
      start = Math.max(0, fileSize - end);
      end = fileSize - 1;
    } else if (isNaN(end)) {
      // Range: bytes=500- (from 500 to end)
      end = fileSize - 1;
    }

    if (start < 0 || end >= fileSize || start > end) {
      throw new DownloadError(
        `Invalid byte range: ${rangeHeader} for file size ${fileSize}`,
        DownloadErrorCode.INVALID_RANGE,
      );
    }

    return {
      start,
      end,
      totalSize: fileSize,
    };
  }

  /**
   * Build Content-Disposition header safely
   */
  public static buildContentDisposition(
    filename: string,
    type: ContentDispositionType = ContentDispositionType.ATTACHMENT,
  ): string {
    const sanitizedFilename = filename.replace(/["\r\n]/g, '_');
    return `${type}; filename="${sanitizedFilename}"; filename*=UTF-8''${encodeURIComponent(sanitizedFilename)}`;
  }
}
