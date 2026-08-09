/**
 * Image Foundation Utilities
 */

import crypto from 'node:crypto';
import path from 'node:path';
import {
  FORMAT_TO_MIME_TYPE_MAP,
  IMAGE_MAGIC_BYTES,
  MIME_TYPE_TO_FORMAT_MAP,
} from './image.constants.js';
import {
  ImageColorSpace,
  ImageDimensions,
  ImageDPI,
  ImageEXIF,
  ImageFormat,
  ImageMemoryEstimate,
} from './image.types.js';

export class ImageUtil {
  /**
   * Detects image format from magic bytes in Buffer
   */
  public static detectMagicBytesFormat(buffer: Buffer): ImageFormat | null {
    if (!buffer || buffer.length < 4) return null;

    // Check SVG text pattern
    const sampleStr = buffer.slice(0, 512).toString('utf8').trim().toLowerCase();
    if (sampleStr.includes('<svg') || (sampleStr.includes('<?xml') && sampleStr.includes('<svg'))) {
      return 'SVG';
    }

    // Check PNG
    if (
      buffer.length >= 8 &&
      IMAGE_MAGIC_BYTES.PNG[0].every((byte, i) => buffer[i] === byte)
    ) {
      return 'PNG';
    }

    // Check JPG / JPEG
    if (
      buffer.length >= 3 &&
      IMAGE_MAGIC_BYTES.JPG[0].every((byte, i) => buffer[i] === byte)
    ) {
      return 'JPG';
    }

    // Check WEBP (RIFF header + WEBP signature)
    if (
      buffer.length >= 12 &&
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return 'WEBP';
    }

    // Check GIF
    if (
      buffer.length >= 6 &&
      (IMAGE_MAGIC_BYTES.GIF[0].every((byte, i) => buffer[i] === byte) ||
        IMAGE_MAGIC_BYTES.GIF[1].every((byte, i) => buffer[i] === byte))
    ) {
      return 'GIF';
    }

    // Check BMP
    if (
      buffer.length >= 2 &&
      IMAGE_MAGIC_BYTES.BMP[0].every((byte, i) => buffer[i] === byte)
    ) {
      return 'BMP';
    }

    // Check TIFF
    if (
      buffer.length >= 4 &&
      (IMAGE_MAGIC_BYTES.TIFF[0].every((byte, i) => buffer[i] === byte) ||
        IMAGE_MAGIC_BYTES.TIFF[1].every((byte, i) => buffer[i] === byte))
    ) {
      return 'TIFF';
    }

    // Check AVIF & HEIC (ftyp atom at byte index 4)
    if (buffer.length >= 12) {
      const ftypStr = buffer.slice(4, 12).toString('ascii');
      if (ftypStr.includes('avif')) return 'AVIF';
      if (ftypStr.includes('heic') || ftypStr.includes('mif1')) return 'HEIC';
    }

    return null;
  }

  /**
   * Calculates cryptographic hash for image content
   */
  public static calculateImageHash(buffer: Buffer, algorithm = 'sha256'): string {
    return crypto.createHash(algorithm).update(buffer).digest('hex');
  }

  /**
   * Detects image dimensions natively from Buffer headers
   */
  public static detectDimensions(buffer: Buffer, format: ImageFormat): ImageDimensions {
    if (!buffer || buffer.length === 0) {
      return { width: 0, height: 0 };
    }

    try {
      switch (format) {
        case 'PNG':
          if (buffer.length >= 24) {
            const width = buffer.readUInt32BE(16);
            const height = buffer.readUInt32BE(20);
            return { width, height };
          }
          break;

        case 'JPG':
        case 'JPEG': {
          let offset = 2;
          while (offset < buffer.length - 8) {
            if (buffer[offset] !== 0xff) break;
            const marker = buffer[offset + 1];
            if (
              (marker >= 0xc0 && marker <= 0xc3) ||
              (marker >= 0xc5 && marker <= 0xc7) ||
              (marker >= 0xc9 && marker <= 0xcb) ||
              (marker >= 0xcd && marker <= 0xcf)
            ) {
              const height = buffer.readUInt16BE(offset + 5);
              const width = buffer.readUInt16BE(offset + 7);
              return { width, height };
            }
            const blockLength = buffer.readUInt16BE(offset + 2);
            offset += 2 + blockLength;
          }
          break;
        }

        case 'GIF':
          if (buffer.length >= 10) {
            const width = buffer.readUInt16LE(6);
            const height = buffer.readUInt16LE(8);
            return { width, height };
          }
          break;

        case 'BMP':
          if (buffer.length >= 26) {
            const width = Math.abs(buffer.readInt32LE(18));
            const height = Math.abs(buffer.readInt32LE(22));
            return { width, height };
          }
          break;

        case 'WEBP':
          if (buffer.length >= 30) {
            if (buffer.toString('ascii', 12, 16) === 'VP8 ') {
              const width = buffer.readUInt16LE(26) & 0x3fff;
              const height = buffer.readUInt16LE(28) & 0x3fff;
              return { width, height };
            } else if (buffer.toString('ascii', 12, 16) === 'VP8L') {
              const b0 = buffer[21];
              const b1 = buffer[22];
              const b2 = buffer[23];
              const b3 = buffer[24];
              const width = 1 + (((b1 & 0x3f) << 8) | b0);
              const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
              return { width, height };
            } else if (buffer.toString('ascii', 12, 16) === 'VP8X') {
              const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
              const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
              return { width, height };
            }
          }
          break;

        case 'SVG': {
          const svgContent = buffer.toString('utf8');
          const widthMatch = svgContent.match(/width=["'](\d+(?:\.\d+)?)["']/i);
          const heightMatch = svgContent.match(/height=["'](\d+(?:\.\d+)?)["']/i);
          const viewBoxMatch = svgContent.match(/viewBox=["']\d+\s+\d+\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)["']/i);

          const width = widthMatch ? Math.round(parseFloat(widthMatch[1])) : viewBoxMatch ? Math.round(parseFloat(viewBoxMatch[1])) : 800;
          const height = heightMatch ? Math.round(parseFloat(heightMatch[1])) : viewBoxMatch ? Math.round(parseFloat(viewBoxMatch[2])) : 600;

          return { width, height };
        }

        default:
          break;
      }
    } catch {
      // Return fallback standard width/height on parse error
    }

    return { width: 0, height: 0 };
  }

  /**
   * Detects color space, channel count, and transparency (alpha) presence
   */
  public static detectColorSpaceAndAlpha(
    buffer: Buffer,
    format: ImageFormat
  ): { space: ImageColorSpace; channels: number; hasAlpha: boolean } {
    let hasAlpha = false;
    let channels = 3;
    let space: ImageColorSpace = 'srgb';

    if (format === 'PNG' && buffer.length >= 26) {
      const colorType = buffer[25];
      // PNG color types: 0 (grayscale), 2 (RGB), 3 (Indexed), 4 (Grayscale+Alpha), 6 (RGBA)
      if (colorType === 4 || colorType === 6) {
        hasAlpha = true;
      }
      if (colorType === 0 || colorType === 4) {
        space = 'gray';
        channels = hasAlpha ? 2 : 1;
      } else if (colorType === 6) {
        channels = 4;
      }
    } else if (format === 'GIF' || format === 'SVG' || format === 'WEBP' || format === 'AVIF') {
      hasAlpha = true;
      channels = 4;
    } else if (format === 'BMP') {
      if (buffer.length >= 30) {
        const bpp = buffer.readUInt16LE(28);
        if (bpp === 32) {
          hasAlpha = true;
          channels = 4;
        }
      }
    }

    return { space, channels, hasAlpha };
  }

  /**
   * Detects image DPI / Density
   */
  public static detectDPI(buffer: Buffer, format: ImageFormat): ImageDPI {
    let x = 72;
    let y = 72;

    if (format === 'PNG' && buffer.length > 30) {
      const physIndex = buffer.indexOf('pHYs');
      if (physIndex !== -1 && physIndex + 13 < buffer.length) {
        const ppuX = buffer.readUInt32BE(physIndex + 4);
        const ppuY = buffer.readUInt32BE(physIndex + 8);
        const unit = buffer[physIndex + 12];
        if (unit === 1) {
          // 1 meter = 39.3701 inches
          x = Math.round(ppuX * 0.0254);
          y = Math.round(ppuY * 0.0254);
        }
      }
    } else if ((format === 'JPG' || format === 'JPEG') && buffer.length > 20) {
      const jfifIndex = buffer.indexOf('JFIF');
      if (jfifIndex !== -1 && jfifIndex + 10 < buffer.length) {
        const densityUnit = buffer[jfifIndex + 7];
        const xDensity = buffer.readUInt16BE(jfifIndex + 8);
        const yDensity = buffer.readUInt16BE(jfifIndex + 10);
        if (xDensity > 0 && yDensity > 0) {
          if (densityUnit === 1) {
            x = xDensity;
            y = yDensity;
          } else if (densityUnit === 2) {
            x = Math.round(xDensity * 2.54);
            y = Math.round(yDensity * 2.54);
          }
        }
      }
    }

    return { x, y };
  }

  /**
   * Basic EXIF metadata extraction
   */
  public static extractExifBasic(buffer: Buffer): ImageEXIF {
    const exif: ImageEXIF = {
      raw: {},
    };

    if (!buffer || buffer.length < 12) return exif;

    try {
      const exifIndex = buffer.indexOf('Exif');
      if (exifIndex !== -1) {
        exif.raw = { exifPresent: true, headerOffset: exifIndex };
      }
    } catch {
      // Return basic initialized EXIF object
    }

    return exif;
  }

  /**
   * Estimates memory consumption for processing an image
   */
  public static estimateImageMemory(
    dimensions: ImageDimensions,
    channels = 4,
    hasAlpha = true
  ): ImageMemoryEstimate {
    const width = Math.max(dimensions.width, 1);
    const height = Math.max(dimensions.height, 1);
    const rawPixelsBytes = width * height * channels;
    const decompressedBufferBytes = Math.round(rawPixelsBytes * 1.5);
    const processRamEstimateBytes = Math.round(decompressedBufferBytes * 2.5);

    // Estimate concurrency recommendation based on memory footprint
    let recommendedMaxConcurrency = 4;
    if (processRamEstimateBytes > 100 * 1024 * 1024) {
      recommendedMaxConcurrency = 1;
    } else if (processRamEstimateBytes > 40 * 1024 * 1024) {
      recommendedMaxConcurrency = 2;
    }

    return {
      rawPixelsBytes,
      decompressedBufferBytes,
      processRamEstimateBytes,
      recommendedMaxConcurrency,
    };
  }

  /**
   * Formats a safe filename from original filename
   */
  public static generateSafeFilename(originalName: string, prefix = 'img'): string {
    const ext = path.extname(originalName) || '.png';
    const base = path.basename(originalName, ext);
    const cleanBase = base.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 64);
    const time = Date.now();
    const random = Math.floor(Math.random() * 10000);
    return `${prefix}_${cleanBase}_${time}_${random}${ext.toLowerCase()}`;
  }

  /**
   * Generates a UUID for an image instance
   */
  public static generateImageUuid(): string {
    return crypto.randomUUID();
  }

  /**
   * Maps MIME string to ImageFormat
   */
  public static mimeToFormat(mimeType: string): ImageFormat | null {
    return MIME_TYPE_TO_FORMAT_MAP[mimeType.toLowerCase()] ?? null;
  }

  /**
   * Maps ImageFormat to MIME string
   */
  public static formatToMime(format: ImageFormat): string {
    return FORMAT_TO_MIME_TYPE_MAP[format] ?? 'application/octet-stream';
  }
}
