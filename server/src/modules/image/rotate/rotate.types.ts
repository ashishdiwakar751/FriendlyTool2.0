/**
 * Image Rotate Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type RotationDirection = 'clockwise' | 'counter-clockwise';

export type FlipMode = 'none' | 'horizontal' | 'vertical' | 'both';

export interface RotateImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface RotateImageOptions {
  angle?: number | string;
  direction?: RotationDirection | string;
  autoOrient?: boolean | string;
  flipHorizontal?: boolean | string;
  flipVertical?: boolean | string;
  backgroundColor?: string;
  preserveMetadata?: boolean | string;
  stripExif?: boolean | string;
  targetFormat?: ImageFormat | string;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface RotateValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedAngle?: number;
  resolvedDirection?: RotationDirection;
  resolvedAutoOrient?: boolean;
  resolvedFlipHorizontal?: boolean;
  resolvedFlipVertical?: boolean;
}

export interface RotateImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  originalDimensions: ImageDimensions;
  finalDimensions: ImageDimensions;
  rotationAngle: number;
  direction: RotationDirection;
  autoOrient: boolean;
  flipMode: FlipMode;
  originalSize: number;
  newSize: number;
  format: ImageFormat;
  mimeType: string;
  metadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
