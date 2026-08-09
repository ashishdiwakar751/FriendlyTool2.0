/**
 * Image Compression Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  CompressImageInputFile,
  CompressImageOptions,
  CompressImageResult,
  CompressValidationResult,
} from './compress.types.js';

export interface ICompressImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ICompressImageService {
  validateInputs(
    file: CompressImageInputFile,
    options?: CompressImageOptions
  ): Promise<CompressValidationResult>;
  compressImage(
    file: Express.Multer.File | CompressImageInputFile,
    options?: CompressImageOptions
  ): Promise<CompressImageResult>;
}
