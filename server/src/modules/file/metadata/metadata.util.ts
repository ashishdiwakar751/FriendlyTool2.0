import * as crypto from 'crypto';
import * as path from 'path';
import { StorageType } from '../storage/storage.types.js';
import {
  AudioVideoMetadata,
  CreateMetadataInput,
  FileMetadata,
  ImageMetadata,
  PdfMetadata,
  UpdateMetadataInput,
  ValidationResult,
} from './metadata.types.js';

/**
 * Pure Utility functions for File Metadata manipulation, hashing, cloning, merging, and validation
 */

/**
 * Generate a standard UUID v4
 */
export function generateUuid(): string {
  return crypto.randomUUID();
}

/**
 * Calculate SHA-256 hash of a buffer or string payload
 * @param content Buffer or string input
 */
export function calculateSha256(content: Buffer | string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Normalize file extension (lowercase, no leading dot)
 * @param fileName Or raw extension string
 */
export function normalizeExtension(fileName: string): string {
  if (!fileName) return '';
  const ext = path.extname(fileName);
  const raw = ext ? ext : fileName;
  return raw.replace(/^\./, '').trim().toLowerCase();
}

/**
 * Normalize MIME type to standard lowercase format
 * @param mimeType Raw MIME string
 */
export function normalizeMimeType(mimeType: string): string {
  if (!mimeType) return 'application/octet-stream';
  return mimeType.trim().toLowerCase();
}

/**
 * Deep clone any metadata object to guarantee immutability
 * @param metadata Target metadata to clone
 */
export function cloneMetadata(metadata: FileMetadata): FileMetadata {
  return JSON.parse(JSON.stringify(metadata));
}

/**
 * Deep merge source partial metadata into target metadata without overwriting defined values with undefined
 * @param target Base metadata object
 * @param source Partial metadata object to merge into target
 */
export function mergeMetadata(
  target: FileMetadata,
  source: Partial<FileMetadata>
): FileMetadata {
  const clonedTarget = cloneMetadata(target);
  if (!source) return clonedTarget;

  const merged: FileMetadata = {
    ...clonedTarget,
    fileName: source.fileName ?? clonedTarget.fileName,
    originalName: source.originalName ?? clonedTarget.originalName,
    uuid: source.uuid ?? clonedTarget.uuid,
    extension: source.extension ?? clonedTarget.extension,
    mimeType: source.mimeType ?? clonedTarget.mimeType,
    fileSize: source.fileSize ?? clonedTarget.fileSize,
    hash: source.hash !== undefined ? source.hash : clonedTarget.hash,
    uploadTime: source.uploadTime ?? clonedTarget.uploadTime,
    lastModified: source.lastModified ?? new Date().toISOString(),
    storageProvider: source.storageProvider ?? clonedTarget.storageProvider,
    storagePath: source.storagePath ?? clonedTarget.storagePath,
    publicUrl: source.publicUrl !== undefined ? source.publicUrl : clonedTarget.publicUrl,
    thumbnailUrl: source.thumbnailUrl !== undefined ? source.thumbnailUrl : clonedTarget.thumbnailUrl,

    image: source.image !== undefined
      ? {
          width: source.image?.width ?? clonedTarget.image?.width ?? null,
          height: source.image?.height ?? clonedTarget.image?.height ?? null,
          dpi: source.image?.dpi ?? clonedTarget.image?.dpi ?? null,
          colorSpace: source.image?.colorSpace ?? clonedTarget.image?.colorSpace ?? null,
          exif: source.image?.exif
            ? { ...(clonedTarget.image?.exif || {}), ...source.image.exif }
            : clonedTarget.image?.exif ?? null,
        }
      : clonedTarget.image ?? null,

    pdf: source.pdf !== undefined
      ? {
          totalPages: source.pdf?.totalPages ?? clonedTarget.pdf?.totalPages ?? null,
          pdfVersion: source.pdf?.pdfVersion ?? clonedTarget.pdf?.pdfVersion ?? null,
        }
      : clonedTarget.pdf ?? null,

    audioVideo: source.audioVideo !== undefined
      ? {
          duration: source.audioVideo?.duration ?? clonedTarget.audioVideo?.duration ?? null,
        }
      : clonedTarget.audioVideo ?? null,

    ocr: source.ocr !== undefined
      ? (source.ocr ? { ...(clonedTarget.ocr || {}), ...source.ocr } : null)
      : clonedTarget.ocr ?? null,

    ai: source.ai !== undefined
      ? (source.ai ? { ...(clonedTarget.ai || {}), ...source.ai } : null)
      : clonedTarget.ai ?? null,
  };

  return merged;
}

/**
 * Extract clean partial metadata from raw input object
 * @param raw Input source object
 */
export function extractMetadata(raw: Record<string, any>): Partial<FileMetadata> {
  if (!raw || typeof raw !== 'object') return {};

  const extracted: Partial<FileMetadata> = {};

  if (typeof raw.fileName === 'string') extracted.fileName = raw.fileName;
  if (typeof raw.originalName === 'string') extracted.originalName = raw.originalName;
  if (typeof raw.uuid === 'string') extracted.uuid = raw.uuid;
  if (typeof raw.extension === 'string') extracted.extension = normalizeExtension(raw.extension);
  if (typeof raw.mimeType === 'string') extracted.mimeType = normalizeMimeType(raw.mimeType);
  if (typeof raw.fileSize === 'number') extracted.fileSize = raw.fileSize;
  if (typeof raw.size === 'number' && extracted.fileSize === undefined) extracted.fileSize = raw.size;
  if (typeof raw.hash === 'string') extracted.hash = raw.hash;
  if (typeof raw.storageProvider === 'string') extracted.storageProvider = raw.storageProvider;
  if (typeof raw.storagePath === 'string') extracted.storagePath = raw.storagePath;
  if (typeof raw.path === 'string' && !extracted.storagePath) extracted.storagePath = raw.path;
  if (typeof raw.publicUrl === 'string') extracted.publicUrl = raw.publicUrl;
  if (typeof raw.url === 'string' && !extracted.publicUrl) extracted.publicUrl = raw.url;
  if (typeof raw.thumbnailUrl === 'string') extracted.thumbnailUrl = raw.thumbnailUrl;

  if (raw.image && typeof raw.image === 'object') {
    extracted.image = {
      width: typeof raw.image.width === 'number' ? raw.image.width : null,
      height: typeof raw.image.height === 'number' ? raw.image.height : null,
      dpi: typeof raw.image.dpi === 'number' ? raw.image.dpi : null,
      colorSpace: typeof raw.image.colorSpace === 'string' ? raw.image.colorSpace : null,
      exif: raw.image.exif && typeof raw.image.exif === 'object' ? raw.image.exif : null,
    };
  }

  if (raw.pdf && typeof raw.pdf === 'object') {
    extracted.pdf = {
      totalPages: typeof raw.pdf.totalPages === 'number' ? raw.pdf.totalPages : null,
      pdfVersion: typeof raw.pdf.pdfVersion === 'string' ? raw.pdf.pdfVersion : null,
    };
  }

  if (raw.audioVideo && typeof raw.audioVideo === 'object') {
    extracted.audioVideo = {
      duration: typeof raw.audioVideo.duration === 'number' ? raw.audioVideo.duration : null,
    };
  }

  if (raw.ocr && typeof raw.ocr === 'object') extracted.ocr = raw.ocr;
  if (raw.ai && typeof raw.ai === 'object') extracted.ai = raw.ai;

  return extracted;
}

/**
 * Validate metadata schema and constraint rules
 * @param metadata Target metadata to validate
 */
export function validateMetadata(metadata: FileMetadata): ValidationResult {
  const errors: string[] = [];

  if (!metadata) {
    return { valid: false, errors: ['Metadata object cannot be null or undefined'] };
  }

  if (!metadata.fileName || typeof metadata.fileName !== 'string') {
    errors.push('fileName is required and must be a non-empty string');
  }

  if (!metadata.uuid || typeof metadata.uuid !== 'string') {
    errors.push('uuid is required and must be a valid string');
  }

  if (!metadata.mimeType || typeof metadata.mimeType !== 'string') {
    errors.push('mimeType is required and must be a non-empty string');
  }

  if (typeof metadata.fileSize !== 'number' || metadata.fileSize < 0) {
    errors.push('fileSize must be a non-negative number');
  }

  if (metadata.image) {
    if (metadata.image.width !== null && (typeof metadata.image.width !== 'number' || metadata.image.width <= 0)) {
      errors.push('image.width must be a positive number if specified');
    }
    if (metadata.image.height !== null && (typeof metadata.image.height !== 'number' || metadata.image.height <= 0)) {
      errors.push('image.height must be a positive number if specified');
    }
    if (metadata.image.dpi !== null && (typeof metadata.image.dpi !== 'number' || metadata.image.dpi <= 0)) {
      errors.push('image.dpi must be a positive number if specified');
    }
  }

  if (metadata.pdf) {
    if (metadata.pdf.totalPages !== null && (typeof metadata.pdf.totalPages !== 'number' || metadata.pdf.totalPages < 0)) {
      errors.push('pdf.totalPages must be a non-negative number if specified');
    }
  }

  if (metadata.audioVideo) {
    if (metadata.audioVideo.duration !== null && (typeof metadata.audioVideo.duration !== 'number' || metadata.audioVideo.duration < 0)) {
      errors.push('audioVideo.duration must be a non-negative number if specified');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Normalize complete FileMetadata instance
 * @param metadata Target metadata to normalize
 */
export function normalizeMetadata(metadata: FileMetadata): FileMetadata {
  const cloned = cloneMetadata(metadata);
  const now = new Date().toISOString();

  cloned.extension = normalizeExtension(cloned.extension || cloned.fileName || '');
  cloned.mimeType = normalizeMimeType(cloned.mimeType);
  cloned.storageProvider = cloned.storageProvider || StorageType.LOCAL;
  cloned.storagePath = cloned.storagePath || '';
  cloned.publicUrl = cloned.publicUrl ?? null;
  cloned.thumbnailUrl = cloned.thumbnailUrl ?? null;
  cloned.hash = cloned.hash ?? null;
  cloned.uploadTime = cloned.uploadTime || now;
  cloned.lastModified = cloned.lastModified || now;

  cloned.image = cloned.image
    ? {
        width: cloned.image.width ?? null,
        height: cloned.image.height ?? null,
        dpi: cloned.image.dpi ?? null,
        colorSpace: cloned.image.colorSpace ?? null,
        exif: cloned.image.exif ?? null,
      }
    : null;

  cloned.pdf = cloned.pdf
    ? {
        totalPages: cloned.pdf.totalPages ?? null,
        pdfVersion: cloned.pdf.pdfVersion ?? null,
      }
    : null;

  cloned.audioVideo = cloned.audioVideo
    ? {
        duration: cloned.audioVideo.duration ?? null,
      }
    : null;

  cloned.ocr = cloned.ocr ?? null;
  cloned.ai = cloned.ai ?? null;

  return cloned;
}

/**
 * Generate a new FileMetadata structure from CreateMetadataInput DTO
 * @param input Input payload
 */
export function generateMetadata(input: CreateMetadataInput): FileMetadata {
  const now = new Date().toISOString();
  const ext = input.extension
    ? normalizeExtension(input.extension)
    : normalizeExtension(input.fileName);

  const baseMetadata: FileMetadata = {
    fileName: input.fileName,
    originalName: input.originalName || input.fileName,
    uuid: input.uuid || generateUuid(),
    extension: ext,
    mimeType: normalizeMimeType(input.mimeType),
    fileSize: input.fileSize,
    hash: input.hash ?? null,
    uploadTime: now,
    lastModified: now,
    storageProvider: input.storageProvider || StorageType.LOCAL,
    storagePath: input.storagePath || '',
    publicUrl: input.publicUrl ?? null,
    thumbnailUrl: input.thumbnailUrl ?? null,
    image: input.image
      ? {
          width: input.image.width ?? null,
          height: input.image.height ?? null,
          dpi: input.image.dpi ?? null,
          colorSpace: input.image.colorSpace ?? null,
          exif: input.image.exif ?? null,
        }
      : null,
    pdf: input.pdf
      ? {
          totalPages: input.pdf.totalPages ?? null,
          pdfVersion: input.pdf.pdfVersion ?? null,
        }
      : null,
    audioVideo: input.audioVideo
      ? {
          duration: input.audioVideo.duration ?? null,
        }
      : null,
    ocr: input.ocr ?? null,
    ai: input.ai ?? null,
  };

  return normalizeMetadata(baseMetadata);
}

/**
 * Update an existing metadata object with patch input
 * @param current Current metadata
 * @param update Patch input
 */
export function updateMetadata(
  current: FileMetadata,
  update: UpdateMetadataInput
): FileMetadata {
  const partialUpdate: Partial<FileMetadata> = {
    ...update,
    image: update.image
      ? {
          width: update.image.width ?? current.image?.width ?? null,
          height: update.image.height ?? current.image?.height ?? null,
          dpi: update.image.dpi ?? current.image?.dpi ?? null,
          colorSpace: update.image.colorSpace ?? current.image?.colorSpace ?? null,
          exif: update.image.exif
            ? { ...(current.image?.exif || {}), ...update.image.exif }
            : current.image?.exif ?? null,
        }
      : current.image,
    pdf: update.pdf
      ? {
          totalPages: update.pdf.totalPages ?? current.pdf?.totalPages ?? null,
          pdfVersion: update.pdf.pdfVersion ?? current.pdf?.pdfVersion ?? null,
        }
      : current.pdf,
    audioVideo: update.audioVideo
      ? {
          duration: update.audioVideo.duration ?? current.audioVideo?.duration ?? null,
        }
      : current.audioVideo,
  };

  return mergeMetadata(current, partialUpdate);
}
