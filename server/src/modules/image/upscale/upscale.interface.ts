/**
 * Image AI Upscale Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  BatchUpscaleResult,
  IUpscaleAdapter,
  UpscaleImageInputFile,
  UpscaleImageOptions,
  UpscaleImageResult,
  UpscaleValidationResult,
} from './upscale.types.js';

export interface IUpscaleImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IUpscaleImageService {
  registerAdapter(adapter: IUpscaleAdapter): void;
  validateInputs(
    file: UpscaleImageInputFile,
    options?: UpscaleImageOptions
  ): Promise<UpscaleValidationResult>;
  upscaleImage(
    file: Express.Multer.File | UpscaleImageInputFile,
    options?: UpscaleImageOptions
  ): Promise<UpscaleImageResult>;
  upscaleBatch(
    files: (Express.Multer.File | UpscaleImageInputFile)[],
    options?: UpscaleImageOptions
  ): Promise<BatchUpscaleResult>;
}
