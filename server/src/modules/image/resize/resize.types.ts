/**
 * Image Resize Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type ResizeMode =
  | 'width-only'
  | 'height-only'
  | 'width-height'
  | 'percentage'
  | 'fit'
  | 'fill'
  | 'stretch'
  | 'contain'
  | 'cover'
  | 'original-aspect-ratio';

export type InterpolationKernel = 'lanczos3' | 'lanczos2' | 'cubic' | 'mitchell' | 'nearest';

export interface ResizeImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface ResizeImageOptions {
  mode?: ResizeMode | string;
  width?: number | string;
  height?: number | string;
  percentage?: number | string;
  preserveAspectRatio?: boolean | string;
  maintainAspectRatio?: boolean | string;
  interpolation?: InterpolationKernel | string;
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside' | string;
  position?: string;
  background?: string;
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

export interface ResizeValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedMode?: ResizeMode;
  targetDimensions?: ImageDimensions;
}

export interface ResizeImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  originalDimensions: ImageDimensions;
  newDimensions: ImageDimensions;
  aspectRatio: {
    numeric: number;
    formatted: string;
  };
  originalSize: number;
  newSize: number;
  format: ImageFormat;
  mimeType: string;
  metadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
