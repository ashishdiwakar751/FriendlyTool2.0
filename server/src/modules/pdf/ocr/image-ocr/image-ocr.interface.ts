/**
 * Image OCR Module - Interfaces
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  ImageOcrInputFile,
  ImageOcrOptions,
  ImageOcrResult,
  ImageOcrValidationResult,
} from './image-ocr.types.js';

export interface IImageOcrRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IImageOcrService {
  validateInputs(
    files: ImageOcrInputFile[],
    options: ImageOcrOptions
  ): Promise<ImageOcrValidationResult>;
  processImageOcr(
    rawFiles: Express.Multer.File[] | ImageOcrInputFile[] | Express.Multer.File | ImageOcrInputFile,
    options: ImageOcrOptions
  ): Promise<ImageOcrResult>;
}
