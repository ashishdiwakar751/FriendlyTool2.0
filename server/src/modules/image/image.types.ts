/**
 * Image Foundation Types
 */

export type ImageFormat =
  | 'PNG'
  | 'JPG'
  | 'JPEG'
  | 'WEBP'
  | 'BMP'
  | 'GIF'
  | 'TIFF'
  | 'SVG'
  | 'AVIF'
  | 'HEIC';

export type ImageEngineProvider =
  | 'SHARP'
  | 'IMAGEMAGICK'
  | 'GRAPHICSMAGICK'
  | 'LIBVIPS'
  | 'CLOUDINARY';

export type ImageColorSpace =
  | 'srgb'
  | 'rgb'
  | 'cmyk'
  | 'gray'
  | 'lab'
  | 'xyz'
  | 'hsl'
  | 'unknown';

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ImageDPI {
  x: number;
  y: number;
}

export interface ImageEXIF {
  make?: string;
  model?: string;
  dateTimeOriginal?: string;
  orientation?: number;
  iso?: number;
  exposureTime?: string;
  fNumber?: number;
  focalLength?: number;
  gps?: {
    latitude?: number;
    longitude?: number;
    altitude?: number;
  };
  raw?: Record<string, unknown>;
}

export interface ImageMetadata {
  format: ImageFormat;
  mimeType: string;
  width: number;
  height: number;
  space: ImageColorSpace;
  channels: number;
  hasAlpha: boolean;
  dpi?: ImageDPI;
  density?: number;
  sizeBytes: number;
  hash: string;
  exif?: ImageEXIF;
  isAnimated?: boolean;
  frameCount?: number;
}

export interface ImageMemoryEstimate {
  rawPixelsBytes: number;
  decompressedBufferBytes: number;
  processRamEstimateBytes: number;
  recommendedMaxConcurrency: number;
}

export interface ImageValidationRule {
  maxSizeBytes?: number;
  maxWidth?: number;
  maxHeight?: number;
  allowedFormats?: ImageFormat[];
  allowAnimated?: boolean;
  requireAlpha?: boolean;
}

export interface ImageValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface LoadedImage {
  id: string;
  originalName: string;
  safeName: string;
  mimeType: string;
  format: ImageFormat;
  buffer: Buffer;
  sizeBytes: number;
  dimensions: ImageDimensions;
  metadata: ImageMetadata;
}
