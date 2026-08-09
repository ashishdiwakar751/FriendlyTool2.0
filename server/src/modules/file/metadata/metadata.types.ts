import { StorageType } from '../storage/storage.types.js';

/**
 * Image domain-specific metadata
 */
export interface ImageMetadata {
  width: number | null;
  height: number | null;
  dpi: number | null;
  colorSpace: string | null;
  exif: Record<string, any> | null;
}

/**
 * PDF domain-specific metadata
 */
export interface PdfMetadata {
  totalPages: number | null;
  pdfVersion: string | null;
}

/**
 * Audio and Video domain-specific metadata
 */
export interface AudioVideoMetadata {
  duration: number | null;
}

/**
 * OCR placeholder metadata for future text extraction
 */
export interface OcrMetadata {
  extractedText?: string;
  confidence?: number;
  language?: string;
  blocks?: Array<Record<string, any>>;
  [key: string]: any;
}

/**
 * AI placeholder metadata for future computer vision & LLM processing
 */
export interface AiMetadata {
  tags?: string[];
  description?: string;
  embeddings?: number[];
  confidenceScores?: Record<string, number>;
  [key: string]: any;
}

/**
 * Core base file metadata properties required for all files
 */
export interface CoreFileMetadata {
  fileName: string;
  originalName: string;
  uuid: string;
  extension: string;
  mimeType: string;
  fileSize: number;
  hash: string | null;
  uploadTime: string;
  lastModified: string;
  storageProvider: StorageType | string;
  storagePath: string;
  publicUrl: string | null;
  thumbnailUrl: string | null;
}

/**
 * Consolidated Unified File Metadata interface supporting generic and domain-specific attributes
 */
export interface FileMetadata extends CoreFileMetadata {
  image?: ImageMetadata | null;
  pdf?: PdfMetadata | null;
  audioVideo?: AudioVideoMetadata | null;
  ocr?: OcrMetadata | Record<string, any> | null;
  ai?: AiMetadata | Record<string, any> | null;
}

/**
 * Input payload for initial metadata generation
 */
export interface CreateMetadataInput {
  fileName: string;
  originalName?: string;
  uuid?: string;
  extension?: string;
  mimeType: string;
  fileSize: number;
  hash?: string | null;
  storageProvider?: StorageType | string;
  storagePath?: string;
  publicUrl?: string | null;
  thumbnailUrl?: string | null;
  image?: Partial<ImageMetadata> | null;
  pdf?: Partial<PdfMetadata> | null;
  audioVideo?: Partial<AudioVideoMetadata> | null;
  ocr?: Record<string, any> | null;
  ai?: Record<string, any> | null;
}

/**
 * Input payload for patching/updating existing file metadata
 */
export interface UpdateMetadataInput {
  fileName?: string;
  originalName?: string;
  extension?: string;
  mimeType?: string;
  fileSize?: number;
  hash?: string | null;
  storageProvider?: StorageType | string;
  storagePath?: string;
  publicUrl?: string | null;
  thumbnailUrl?: string | null;
  image?: Partial<ImageMetadata> | null;
  pdf?: Partial<PdfMetadata> | null;
  audioVideo?: Partial<AudioVideoMetadata> | null;
  ocr?: Record<string, any> | null;
  ai?: Record<string, any> | null;
}

/**
 * Metadata Validation Result structure
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
