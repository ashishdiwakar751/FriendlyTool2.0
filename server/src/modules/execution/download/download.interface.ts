/**
 * Download Engine - Interfaces & Contracts
 */

import {
  DownloadTokenPayload,
  SignedUrlOptions,
  DownloadStreamResult,
  DownloadMetrics,
  ByteRange,
  ContentDispositionType,
} from './download.types.js';

export interface IDownloadTokenService {
  generateToken(options: SignedUrlOptions): string;
  verifyToken(token: string): DownloadTokenPayload;
  invalidateToken(nonce: string): Promise<boolean>;
  isTokenInvalidated(nonce: string): Promise<boolean>;
}

export interface ISignedUrlGenerator {
  generateSignedUrl(baseUrl: string, options: SignedUrlOptions): string;
}

export interface IDownloadAuditLogger {
  logDownload(
    fileId: string,
    userId?: string,
    ip?: string,
    metrics?: DownloadMetrics,
  ): Promise<void>;
}

export interface IDownloadService {
  authorizeDownload(fileId: string, userId?: string): Promise<boolean>;
  generateDownloadToken(optionsOrFileId: SignedUrlOptions | string, userId?: string, expiresIn?: number): Promise<string>;
  generateToken(fileIdOrOptions: string | SignedUrlOptions, expiresInOrUserId?: number | string): string;
  createDownloadToken(optionsOrFileId: any, expiresIn?: number): string | Promise<string>;
  createDownloadRecord?(data: any): Promise<any>;
  generateSignedToken?(options: any): any;
  getDownloadLink?(fileId: string, options?: any): Promise<{ url: string }>;
  generateSignedUrl(baseUrl: string, options: SignedUrlOptions): Promise<string>;
  verifyAndConsumeToken(token: string): Promise<DownloadTokenPayload>;
  prepareDownloadStream(
    fileIdOrToken: string,
    userId?: string,
    rangeHeader?: string,
    disposition?: ContentDispositionType,
    ipAddress?: string,
  ): Promise<DownloadStreamResult>;
  incrementDownloadCounter(fileId: string): Promise<number>;
  parseByteRange(rangeHeader: string, fileSize: number): ByteRange | undefined;
}
