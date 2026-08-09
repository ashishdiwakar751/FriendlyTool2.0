/**
 * Image Crop Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  CropImageInputFile,
  CropImageOptions,
  CropImageResult,
  CropValidationResult,
} from './crop.types.js';

export interface ICropImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ICropImageService {
  validateInputs(
    file: CropImageInputFile,
    options?: CropImageOptions
  ): Promise<CropValidationResult>;
  cropImage(
    file: Express.Multer.File | CropImageInputFile,
    options?: CropImageOptions
  ): Promise<CropImageResult>;
}
