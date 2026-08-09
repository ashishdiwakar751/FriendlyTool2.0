/**
 * Image Convert Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type ImageConvertInputFormat =
  | 'PNG'
  | 'JPG'
  | 'JPEG'
  | 'WEBP'
  | 'AVIF'
  | 'BMP'
  | 'TIFF'
  | 'GIF'
  | 'SVG'
  | 'HEIC';

export type ImageConvertOutputFormat =
  | 'PNG'
  | 'JPG'
  | 'JPEG'
  | 'WEBP'
  | 'AVIF'
  | 'BMP'
  | 'TIFF'
  | 'GIF'
  | 'PDF'
  | 'SVG';

export type ConvertColorSpace =
  | 'srgb'
  | 'rgb'
  | 'cmyk'
  | 'gray'
  | 'grayscale'
  | 'b-w'
  | 'lab'
  | 'xyz';

export type TransparencyHandling = 'preserve' | 'remove' | 'flatten' | 'auto';

export interface ConvertImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface ConvertImageOptions {
  targetFormat?: ImageConvertOutputFormat | string;
  quality?: number | string; // 1 - 100
  lossless?: boolean | string;
  colorSpace?: ConvertColorSpace | string;
  preserveMetadata?: boolean | string;
  stripExif?: boolean | string;
  transparencyHandling?: TransparencyHandling | string;
  backgroundColor?: string; // Hex color string for alpha flattening e.g., '#FFFFFF'
  preserveAnimated?: boolean | string; // Preservation for animated GIF/WEBP
  customFilename?: string;

  // Context metadata
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface ConvertValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedTargetFormat?: ImageConvertOutputFormat;
  resolvedQuality?: number;
  resolvedLossless?: boolean;
  resolvedColorSpace?: ConvertColorSpace;
  resolvedPreserveMetadata?: boolean;
  resolvedStripExif?: boolean;
}

export interface ConvertImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  sourceFormat: ImageFormat | string;
  targetFormat: ImageConvertOutputFormat | string;
  originalSize: number;
  convertedSize: number;
  originalDimensions: ImageDimensions;
  finalDimensions: ImageDimensions;
  mimeType: string;
  quality: number;
  lossless: boolean;
  colorSpace: string;
  metadataPreserved: boolean;
  exifStripped: boolean;
  outputMetadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}

export interface BatchConvertResult {
  totalFiles: number;
  successful: number;
  failed: number;
  results: ConvertImageResult[];
  errors?: { filename: string; error: string }[];
}
