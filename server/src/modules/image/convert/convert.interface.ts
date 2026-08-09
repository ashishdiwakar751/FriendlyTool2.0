/**
 * Image Convert Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  BatchConvertResult,
  ConvertImageInputFile,
  ConvertImageOptions,
  ConvertImageResult,
  ConvertValidationResult,
} from './convert.types.js';

export interface IConvertImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IConvertImageService {
  validateInputs(
    file: ConvertImageInputFile,
    options?: ConvertImageOptions
  ): Promise<ConvertValidationResult>;
  convertImage(
    file: Express.Multer.File | ConvertImageInputFile,
    options?: ConvertImageOptions
  ): Promise<ConvertImageResult>;
  convertBatch(
    files: (Express.Multer.File | ConvertImageInputFile)[],
    options?: ConvertImageOptions
  ): Promise<BatchConvertResult>;
}
