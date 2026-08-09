/**
 * Compress PDF Tool - Data Types & Enums
 */

export enum CompressionLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  EXTREME = 'EXTREME',
  SCREEN = 'SCREEN',
  EBOOK = 'EBOOK',
  PRINTER = 'PRINTER',
  PREPRESS = 'PREPRESS',
}

export interface CompressPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype?: string;
  size?: number;
}

export interface CompressPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  customFilename?: string;
  compressionLevel?: CompressionLevel | string;
}

export interface CompressPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: string;
  downloadUrl: string;
  downloadToken: string;
  pageCount: number;
  processingTimeMs: number;
}

export interface CompressValidationResult {
  isValid: boolean;
  errors: string[];
  compressionLevel?: CompressionLevel;
}
