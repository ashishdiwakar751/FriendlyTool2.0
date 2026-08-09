/**
 * Image Watermark Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type WatermarkType = 'text' | 'image';

export type WatermarkPositionPreset =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center-left'
  | 'center'
  | 'center-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'custom'
  | 'tile';

export interface TextWatermarkOptions {
  text: string;
  fontFamily?: string;
  fontSize?: number | string;
  bold?: boolean | string;
  italic?: boolean | string;
  underline?: boolean | string;
  textColor?: string;
  backgroundColor?: string;
  opacity?: number | string; // 0 - 100
  rotation?: number | string; // angle in degrees
}

export interface ImageWatermarkOptions {
  scale?: number | string; // e.g. 0.5 or 50%
  width?: number | string;
  height?: number | string;
  opacity?: number | string; // 0 - 100
  rotation?: number | string;
}

export interface WatermarkInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface WatermarkImageOptions {
  watermarkType?: WatermarkType | string;

  // Position settings
  position?: WatermarkPositionPreset | string;
  x?: number | string;
  y?: number | string;

  // Text watermark settings
  textOptions?: TextWatermarkOptions;

  // Image watermark settings & file
  imageOptions?: ImageWatermarkOptions;
  watermarkFile?: WatermarkInputFile;

  // Global watermark settings
  opacity?: number | string; // 0 - 100
  rotation?: number | string; // Angle in degrees

  // Common image options
  preserveMetadata?: boolean | string;
  stripExif?: boolean | string;
  targetFormat?: ImageFormat | string;
  customFilename?: string;

  // Context metadata
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface WatermarkValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedWatermarkType?: WatermarkType;
  resolvedPosition?: WatermarkPositionPreset;
  resolvedOpacity?: number; // 0 - 100
  resolvedRotation?: number;
  resolvedX?: number;
  resolvedY?: number;
}

export interface WatermarkImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  watermarkType: WatermarkType;
  position: WatermarkPositionPreset;
  opacity: number; // 0 - 100
  originalDimensions: ImageDimensions;
  finalDimensions: ImageDimensions;
  originalSize: number;
  newSize: number;
  format: ImageFormat;
  mimeType: string;
  metadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
