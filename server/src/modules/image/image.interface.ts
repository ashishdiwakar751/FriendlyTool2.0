/**
 * Image Foundation Interfaces
 */

import {
  ImageDimensions,
  ImageEngineProvider,
  ImageMemoryEstimate,
  ImageMetadata,
  ImageValidationRule,
  ImageValidationResult,
  LoadedImage,
} from './image.types.js';

export interface IImageEngine {
  getName(): ImageEngineProvider;
  isAvailable(): Promise<boolean>;
  extractMetadata(buffer: Buffer): Promise<ImageMetadata>;
  validate(buffer: Buffer): Promise<ImageValidationResult>;
}

export interface IImageService {
  loadImage(input: Buffer | string, originalName?: string): Promise<LoadedImage>;
  validate(
    image: LoadedImage | Buffer,
    rules?: Partial<ImageValidationRule>
  ): Promise<ImageValidationResult>;
  extractMetadata(buffer: Buffer, originalName?: string): Promise<ImageMetadata>;
  estimateMemory(
    dimensions: ImageDimensions,
    channels?: number,
    hasAlpha?: boolean
  ): ImageMemoryEstimate;
  cleanup(loadedImage: LoadedImage | string): Promise<void>;
}
