/**
 * Image Resize Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  ResizeImageInputFile,
  ResizeImageOptions,
  ResizeImageResult,
  ResizeValidationResult,
} from './resize.types.js';

export interface IResizeImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IResizeImageService {
  validateInputs(
    file: ResizeImageInputFile,
    options?: ResizeImageOptions
  ): Promise<ResizeValidationResult>;
  resizeImage(
    file: Express.Multer.File | ResizeImageInputFile,
    options?: ResizeImageOptions
  ): Promise<ResizeImageResult>;
}
