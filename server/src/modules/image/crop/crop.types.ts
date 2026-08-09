/**
 * Image Crop Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type CropMode =
  | 'rectangle'
  | 'square'
  | 'circle'
  | 'free'
  | 'aspect-ratio'
  | 'auto'
  | 'center'
  | 'face-aware';

export type PresetAspectRatio = '1:1' | '4:3' | '16:9' | '3:2' | '9:16' | string;

export interface CropCoordinates {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface CropImageOptions {
  mode?: CropMode | string;
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  aspectRatio?: PresetAspectRatio;
  preserveMetadata?: boolean | string;
  stripExif?: boolean | string;
  circularMask?: boolean | string;
  targetFormat?: ImageFormat | string;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface CropValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedMode?: CropMode;
  cropCoordinates?: CropCoordinates;
}

export interface CropImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  originalDimensions: ImageDimensions;
  cropDimensions: ImageDimensions;
  cropCoordinates: CropCoordinates;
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
