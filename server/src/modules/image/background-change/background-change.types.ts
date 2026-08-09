/**
 * Image Background Change Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type BackgroundChangeType =
  | 'transparent'
  | 'solid'
  | 'gradient'
  | 'image'
  | 'blur'
  | 'pattern'
  | 'custom';

export type PatternType =
  | 'grid'
  | 'dots'
  | 'checkerboard'
  | 'stripes'
  | 'polka'
  | 'diagonal-lines';

export type GradientDirection =
  | 'to-r'
  | 'to-l'
  | 'to-b'
  | 'to-t'
  | 'to-br'
  | 'to-bl'
  | 'to-tr'
  | 'to-tl'
  | 'radial';

export interface BackgroundChangeInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface EdgeRefinementOptions {
  enabled?: boolean;
  threshold?: number; // 0 - 255
  featherRadius?: number; // px, 0 - 50
  smoothness?: number; // 0 - 10
}

export interface ShadowBlendingOptions {
  enabled?: boolean;
  color?: string;
  blur?: number;
  opacity?: number; // 0 - 1
  offsetX?: number;
  offsetY?: number;
}

export interface BackgroundChangeOptions {
  backgroundType?: BackgroundChangeType | string;
  backgroundColor?: string; // Hex / CSS color string for solid or pattern
  gradientColors?: string[] | string; // Hex / CSS colors e.g., ['#ff7e5f', '#feb47b'] or comma-separated
  gradientDirection?: GradientDirection | string;

  // Custom background image provided as buffer or via separate file
  backgroundImageFile?: BackgroundChangeInputFile;
  backgroundImageUrl?: string;

  // Blur background options
  blurSigma?: number | string; // Blur radius/sigma (1 - 100)

  // Pattern options
  patternType?: PatternType | string;
  patternColor?: string;
  patternBgColor?: string;
  patternScale?: number | string;

  // Mask & Edge refinement options
  edgeRefinement?: boolean | string | EdgeRefinementOptions;
  feathering?: boolean | string | number; // feathering blur radius in px
  threshold?: number | string; // threshold value for alpha channel segmentation

  // Shadow blending options
  shadowBlending?: boolean | string | ShadowBlendingOptions;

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

export interface BackgroundChangeValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedBackgroundType?: BackgroundChangeType;
  resolvedBackgroundColor?: string;
  resolvedFeatherRadius?: number;
}

export interface BackgroundChangeResult {
  jobId: string;
  fileId: string;
  filename: string;
  backgroundType: BackgroundChangeType;
  backgroundColor?: string;
  originalDimensions: ImageDimensions;
  finalDimensions: ImageDimensions;
  originalSize: number;
  newSize: number;
  format: ImageFormat;
  mimeType: string;
  foregroundMetadata: ImageMetadata;
  outputMetadata: ImageMetadata;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}

export interface IBackgroundChangeAdapter {
  name: string;
  isAvailable(): Promise<boolean>;
  changeBackground(
    buffer: Buffer,
    options: BackgroundChangeOptions,
    bgBuffer?: Buffer
  ): Promise<{ resultBuffer: Buffer }>;
}
