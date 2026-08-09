/**
 * Download Engine - Types & Enums
 */

import { Readable } from 'stream';

export enum ContentDispositionType {
  ATTACHMENT = 'attachment',
  INLINE = 'inline',
}

export enum DownloadErrorCode {
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  UNAUTHORIZED = 'UNAUTHORIZED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  PATH_TRAVERSAL_DETECTED = 'PATH_TRAVERSAL_DETECTED',
  INVALID_RANGE = 'INVALID_RANGE',
  STORAGE_ERROR = 'STORAGE_ERROR',
  TOKEN_ALREADY_USED = 'TOKEN_ALREADY_USED',
}

export interface DownloadTokenPayload {
  fileId: string;
  userId?: string;
  isOneTime?: boolean;
  expiresAt: number;
  nonce: string;
  disposition?: ContentDispositionType;
}

export interface SignedUrlOptions {
  fileId: string;
  userId?: string;
  expiresInSeconds?: number;
  isOneTime?: boolean;
  disposition?: ContentDispositionType;
  customFilename?: string;
}

export interface ByteRange {
  start: number;
  end: number;
  totalSize: number;
}

export interface DownloadStreamResult {
  stream: Readable;
  statusCode: 200 | 206;
  headers: Record<string, string | number>;
  range?: ByteRange;
  fileId: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface DownloadMetrics {
  fileId: string;
  userId?: string;
  bytesDownloaded: number;
  durationMs: number;
  isPartial: boolean;
  timestamp: Date;
}

export interface DownloadSecurityConfig {
  secretKey?: string;
  defaultExpirationSeconds?: number;
  allowPublicDownloads?: boolean;
  enableThrottling?: boolean;
  maxRateBytesPerSec?: number;
}

export class DownloadError extends Error {
  public readonly code: DownloadErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: DownloadErrorCode = DownloadErrorCode.STORAGE_ERROR,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'DownloadError';
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
