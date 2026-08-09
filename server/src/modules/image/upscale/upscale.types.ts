/**
 * Image AI Upscale Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type UpscaleInputFormat =
  | 'PNG'
  | 'JPG'
  | 'JPEG'
  | 'WEBP'
  | 'AVIF'
  | 'BMP'
  | 'TIFF';

export type UpscaleFactor = '2x' | '4x' | '8x' | 'custom';

export type UpscaleMode =
  | 'standard'
  | 'photo'
  | 'portrait'
  | 'anime'
  | 'artwork'
  | 'text'
  | 'low_res_recovery';

export type UpscaleProviderType =
  | 'default'
  | 'real-esrgan'
  | 'esrgan'
  | 'swinir'
  | 'upscayl'
  | 'topaz-api';

export interface UpscaleImageInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface UpscaleImageOptions {
  scaleFactor?: UpscaleFactor | number | string; // '2x', '4x', '8x', 2, 4, 8, or custom numeric scale
  customScale?: number | string;
  targetWidth?: number | string;
  targetHeight?: number | string;
  mode?: UpscaleMode | string;
  provider?: UpscaleProviderType | string;
  qualityEnhancement?: boolean | string;
  edgeEnhancement?: boolean | string;
  noiseReduction?: boolean | string | number;
  sharpening?: boolean | string | number;
  faceEnhancement?: boolean | string;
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

export interface UpscaleValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedScaleFactor?: string;
  resolvedScaleMultiplier?: number;
  resolvedMode?: UpscaleMode;
  resolvedProvider?: UpscaleProviderType;
  resolvedQualityEnhancement?: boolean;
  resolvedEdgeEnhancement?: boolean;
  resolvedNoiseReduction?: number;
  resolvedSharpening?: number;
  resolvedFaceEnhancement?: boolean;
  targetDimensions?: ImageDimensions;
}

export interface UpscaleImageResult {
  jobId: string;
  fileId: string;
  filename: string;
  originalResolution: ImageDimensions;
  upscaledResolution: ImageDimensions;
  scaleFactor: string;
  processingMode: string;
  providerUsed: string;
  originalSize: number;
  upscaledSize: number;
  format: ImageFormat;
  mimeType: string;
  metadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}

export interface BatchUpscaleResult {
  totalFiles: number;
  successful: number;
  failed: number;
  results: UpscaleImageResult[];
  errors?: { filename: string; error: string }[];
}

export interface IUpscaleAdapter {
  readonly name: UpscaleProviderType;
  isAvailable(): Promise<boolean>;
  upscaleImage(
    buffer: Buffer,
    scaleMultiplier: number,
    mode: UpscaleMode,
    options?: {
      qualityEnhancement?: boolean;
      edgeEnhancement?: boolean;
      noiseReduction?: number;
      sharpening?: number;
      faceEnhancement?: boolean;
    }
  ): Promise<{ resultBuffer: Buffer; metadata?: Record<string, any> }>;
}
