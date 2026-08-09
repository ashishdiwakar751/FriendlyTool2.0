/**
 * Image Foundation Constants
 */

import { ImageEngineProvider, ImageFormat } from './image.types.js';

export const SUPPORTED_IMAGE_FORMATS: readonly ImageFormat[] = [
  'PNG',
  'JPG',
  'JPEG',
  'WEBP',
  'BMP',
  'GIF',
  'TIFF',
  'SVG',
  'AVIF',
  'HEIC',
] as const;

export const SUPPORTED_IMAGE_ENGINES: readonly ImageEngineProvider[] = [
  'SHARP',
  'IMAGEMAGICK',
  'GRAPHICSMAGICK',
  'LIBVIPS',
  'CLOUDINARY',
] as const;

export const IMAGE_VALIDATION_LIMITS = {
  MAX_SIZE_BYTES: 100 * 1024 * 1024, // 100MB
  MAX_WIDTH: 20000,
  MAX_HEIGHT: 20000,
} as const;

export const MIME_TYPE_TO_FORMAT_MAP: Record<string, ImageFormat> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPG',
  'image/jpg': 'JPG',
  'image/webp': 'WEBP',
  'image/bmp': 'BMP',
  'image/x-ms-bmp': 'BMP',
  'image/gif': 'GIF',
  'image/tiff': 'TIFF',
  'image/svg+xml': 'SVG',
  'image/avif': 'AVIF',
  'image/heic': 'HEIC',
  'image/heif': 'HEIC',
};

export const FORMAT_TO_MIME_TYPE_MAP: Record<ImageFormat, string> = {
  PNG: 'image/png',
  JPG: 'image/jpeg',
  JPEG: 'image/jpeg',
  WEBP: 'image/webp',
  BMP: 'image/bmp',
  GIF: 'image/gif',
  TIFF: 'image/tiff',
  SVG: 'image/svg+xml',
  AVIF: 'image/avif',
  HEIC: 'image/heic',
};

export const IMAGE_MAGIC_BYTES: Record<ImageFormat, number[][]> = {
  PNG: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  JPG: [[0xff, 0xd8, 0xff]],
  JPEG: [[0xff, 0xd8, 0xff]],
  WEBP: [
    [0x52, 0x49, 0x46, 0x46], // 'RIFF' offset 0
  ],
  BMP: [[0x42, 0x4d]], // 'BM'
  GIF: [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
  ],
  TIFF: [
    [0x49, 0x49, 0x2a, 0x00], // Little endian
    [0x4d, 0x4d, 0x00, 0x2a], // Big endian
  ],
  SVG: [], // Detected via string inspection
  AVIF: [[0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]], // ftyp avif offset 4
  HEIC: [
    [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63], // ftyp heic offset 4
    [0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31], // ftyp mif1 offset 4
  ],
};

export const IMAGE_ERROR_MESSAGES = {
  CORRUPTED_IMAGE: 'Image file is corrupted or unreadable.',
  UNSUPPORTED_FORMAT: 'Unsupported image format.',
  INVALID_MIME: 'Invalid or missing MIME type.',
  INVALID_MAGIC_BYTES: 'Invalid magic bytes detected for file.',
  EXCEEDS_MAX_SIZE: `Image size exceeds the maximum limit of ${IMAGE_VALIDATION_LIMITS.MAX_SIZE_BYTES / (1024 * 1024)}MB.`,
  EXCEEDS_MAX_DIMENSIONS: `Image dimensions exceed maximum limit of ${IMAGE_VALIDATION_LIMITS.MAX_WIDTH}x${IMAGE_VALIDATION_LIMITS.MAX_HEIGHT}.`,
  FILE_NOT_FOUND: 'Image file path does not exist.',
  ENGINE_NOT_FOUND: 'Requested image processing engine provider is not registered.',
} as const;
