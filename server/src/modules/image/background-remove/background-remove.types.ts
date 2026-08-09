/**
 * Image Background Remove Tool - Types
 */

import { ImageDimensions, ImageFormat, ImageMetadata } from '../image.types.js';

export type BackgroundRemovalMode = 'auto-ai' | 'foreground' | 'person' | 'object';

export type BackgroundType = 'transparent' | 'solid' | 'custom';

export type BackgroundRemovalProviderType =
  | 'default'
  | 'rembg'
  | 'u2net'
  | 'mediapipe'
  | 'bria'
  | 'clipdrop'
  | 'remove.bg';

export interface BackgroundRemoveInputFile {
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

export interface BackgroundRemoveOptions {
  mode?: BackgroundRemovalMode | string;
  backgroundType?: BackgroundType | string;
  backgroundColor?: string; // Hex color string or color name
  provider?: BackgroundRemovalProviderType | string;

  // Mask & Edge refinement options
  edgeRefinement?: boolean | string | EdgeRefinementOptions;
  feathering?: boolean | string | number; // feathering blur radius in px
  threshold?: number | string; // threshold value for alpha channel segmentation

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

export interface BackgroundRemoveValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  detectedFormat?: ImageFormat;
  resolvedMode?: BackgroundRemovalMode;
  resolvedBackgroundType?: BackgroundType;
  resolvedBackgroundColor?: string;
  resolvedProvider?: BackgroundRemovalProviderType;
  resolvedFeatherRadius?: number;
}

export interface BackgroundRemoveResult {
  jobId: string;
  fileId: string;
  filename: string;
  mode: BackgroundRemovalMode;
  backgroundType: BackgroundType;
  backgroundColor?: string;
  providerUsed: BackgroundRemovalProviderType;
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

/**
 * Adapter interface for AI background removal providers (rembg, u2net, mediapipe, bria, clipdrop, remove.bg, default)
 */
export interface IBackgroundRemovalAdapter {
  name: BackgroundRemovalProviderType;
  isAvailable(): Promise<boolean>;
  removeBackground(
    buffer: Buffer,
    mode: BackgroundRemovalMode,
    options?: BackgroundRemoveOptions
  ): Promise<{ maskBuffer?: Buffer; resultBuffer?: Buffer }>;
}
