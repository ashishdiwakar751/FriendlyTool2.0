/**
 * Rotate PDF Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  RotatePdfInputFile,
  RotatePdfOptions,
  RotatePdfResult,
  RotateValidationResult,
} from './rotate.types.js';

export interface IRotateRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IRotateService {
  validateInputs(
    file: RotatePdfInputFile,
    rotation: string | number,
    pages?: string | number | number[],
    applyToAll?: boolean | string
  ): Promise<RotateValidationResult>;
  rotatePdf(
    file: Express.Multer.File | RotatePdfInputFile,
    options: RotatePdfOptions
  ): Promise<RotatePdfResult>;
}
