import { SupportedFileType, SupportedMimeType } from '../types/file.types.js';

/**
 * Maximum upload limit: 100 MB in bytes.
 */
export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 104,857,600 bytes

/**
 * Default supported file extensions.
 */
export const ALLOWED_EXTENSIONS: SupportedFileType[] = [
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'bmp',
  'tiff',
  'svg',
  'docx',
  'xlsx',
  'pptx',
  'txt',
];

/**
 * Mapping between supported file extension and standard MIME type.
 */
export const EXTENSION_TO_MIME_MAP: Record<SupportedFileType, SupportedMimeType> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
  svg: 'image/svg+xml',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
};

/**
 * Mapping between MIME type and primary supported file extension.
 */
export const MIME_TO_EXTENSION_MAP: Record<SupportedMimeType, SupportedFileType> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
  'image/svg+xml': 'svg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
};

/**
 * Known binary magic number byte signatures for file type identification.
 */
export const MAGIC_NUMBERS: Record<string, number[][]> = {
  pdf: [[0x25, 0x50, 0x44, 0x46]], // %PDF
  png: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  jpg: [
    [0xff, 0xd8, 0xff, 0xe0],
    [0xff, 0xd8, 0xff, 0xe1],
    [0xff, 0xd8, 0xff, 0xe2],
    [0xff, 0xd8, 0xff, 0xe3],
    [0xff, 0xd8, 0xff, 0xee],
    [0xff, 0xd8, 0xff, 0xdb],
  ],
  jpeg: [
    [0xff, 0xd8, 0xff, 0xe0],
    [0xff, 0xd8, 0xff, 0xe1],
    [0xff, 0xd8, 0xff, 0xe2],
    [0xff, 0xd8, 0xff, 0xe3],
    [0xff, 0xd8, 0xff, 0xee],
    [0xff, 0xd8, 0xff, 0xdb],
  ],
  webp: [[0x52, 0x49, 0x46, 0x46]], // RIFF signature (followed by WEBP at offset 8)
  gif: [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
  ],
  bmp: [[0x42, 0x4d]], // BM
  tiff: [
    [0x49, 0x49, 0x2a, 0x00], // Little-endian
    [0x4d, 0x4d, 0x00, 0x2a], // Big-endian
  ],
  docx: [[0x50, 0x4b, 0x03, 0x04]], // PK (ZIP container)
  xlsx: [[0x50, 0x4b, 0x03, 0x04]], // PK (ZIP container)
  pptx: [[0x50, 0x4b, 0x03, 0x04]], // PK (ZIP container)
};

/**
 * List of dangerous/executable extensions that must be rejected unconditionally.
 */
export const EXECUTABLE_EXTENSIONS = new Set<string>([
  'exe',
  'bat',
  'cmd',
  'sh',
  'php',
  'js',
  'mjs',
  'cjs',
  'vbs',
  'scr',
  'dll',
  'so',
  'com',
  'cpl',
  'jar',
  'py',
  'pl',
  'rb',
  'ps1',
  'htm',
  'html',
  'xhtml',
  'cgi',
  'asp',
  'aspx',
  'jsp',
  'action',
  'bash',
  'zsh',
]);

/**
 * Dangerous characters regex to strip/sanitize from uploaded file names.
 */
export const SANITIZE_FILENAME_REGEX = /[^a-zA-Z0-9_\-\.]/g;

/**
 * Regex patterns to detect dangerous path traversal attempts.
 */
export const PATH_TRAVERSAL_REGEX = /(\.\.[\/\\]|\%2e\%2e[\/\\]|\%00)/i;
