/**
 * Image Compression Tool - Types
 */

import { ImageFormat, ImageMetadata } from '../image.types.js';

export type CompressionMode = 'lossless' | 'lossy' | 'balanced' | 'maximum' | 'custom';

export interface CompressImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface CompressImageOptions {
  mode?: CompressionMode | string;
  quality?: number | string;
  preserveMetadata?: boolean | string;
  stripExif?: boolean | string;
  targetFormat?: ImageFormat | string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  customFilename?: string;
}

export interface CompressValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedMode?: CompressionMode;
  resolvedQuality?: number;
}

export interface CompressImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  originalSize: number;
  compressedSize: number;
  compressionPercentage: number;
  compressionRatio: string;
  format: ImageFormat;
  mimeType: string;
  width: number;
  height: number;
  metadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
