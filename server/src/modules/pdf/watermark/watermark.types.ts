/**
 * Watermark PDF Tool - Type Definitions
 */

export type WatermarkType = 'text' | 'image';

export type WatermarkPlacement = 'all' | 'first' | 'last' | 'selected';

export type TextAlignment = 'left' | 'center' | 'right';

export type WatermarkPositionPreset =
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'center-left'
  | 'center-right'
  | 'top-center'
  | 'bottom-center';

export interface InputPdfFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface InputImageFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface TextWatermarkOptions {
  text: string;
  fontSize?: number | string;
  fontColor?: string;
  opacity?: number | string; // 0–100
  rotation?: number | string; // Angle in degrees
  bold?: boolean | string;
  italic?: boolean | string;
  underline?: boolean | string;
  alignment?: TextAlignment;
  x?: number | string;
  y?: number | string;
  position?: WatermarkPositionPreset | string;
}

export interface ImageWatermarkOptions {
  scale?: number | string;
  width?: number | string;
  height?: number | string;
  opacity?: number | string; // 0–100
  rotation?: number | string; // Angle in degrees
  x?: number | string;
  y?: number | string;
  position?: WatermarkPositionPreset | string;
}

export interface WatermarkPdfOptions {
  watermarkType: WatermarkType | string;
  textOptions?: TextWatermarkOptions;
  imageOptions?: ImageWatermarkOptions;
  imageFile?: InputImageFile;
  placement?: WatermarkPlacement | string;
  pages?: string | number | (number | string)[];
  applyToAll?: boolean | string;
  userId?: string;
  customFilename?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface WatermarkValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedType?: WatermarkType;
  normalizedPages?: number[];
  normalizedOpacity?: number; // 0.0 to 1.0
  normalizedFontSize?: number;
  normalizedFontColor?: { r: number; g: number; b: number };
  normalizedRotation?: number;
  normalizedScale?: number;
  normalizedWidth?: number;
  normalizedHeight?: number;
}

export interface WatermarkPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  watermarkType: WatermarkType;
  totalPages: number;
  pagesModified: number[];
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
