/**
 * Image Watermark Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  WatermarkImageOptions,
  WatermarkImageResult,
  WatermarkInputFile,
  WatermarkValidationResult,
} from './watermark.types.js';

export interface IWatermarkImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IWatermarkImageService {
  validateInputs(
    baseFile: WatermarkInputFile,
    options?: WatermarkImageOptions
  ): Promise<WatermarkValidationResult>;

  applyWatermark(
    baseFile: Express.Multer.File | WatermarkInputFile,
    options?: WatermarkImageOptions
  ): Promise<WatermarkImageResult>;
}
