/**
 * Image Rotate Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  RotateImageInputFile,
  RotateImageOptions,
  RotateImageResult,
  RotateValidationResult,
} from './rotate.types.js';

export interface IRotateImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IRotateImageService {
  validateInputs(
    file: RotateImageInputFile,
    options?: RotateImageOptions
  ): Promise<RotateValidationResult>;
  rotateImage(
    file: Express.Multer.File | RotateImageInputFile,
    options?: RotateImageOptions
  ): Promise<RotateImageResult>;
}
