/**
 * Rotate PDF Tool - Type Definitions
 */

export interface RotatePdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export type RotationAngleInput = number | string;

export type RotationDirection = 'clockwise' | 'counter-clockwise' | 'cw' | 'ccw';

export interface RotatePdfOptions {
  rotation: RotationAngleInput;
  pages?: string | number | number[];
  applyToAll?: boolean | string;
  userId?: string;
  customFilename?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
}

export interface RotatePdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  totalPages: number;
  rotatedPages: number[];
  rotationAngle: number;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}

export interface RotateValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedPages?: number[];
  normalizedAngleClockwise?: number;
}
