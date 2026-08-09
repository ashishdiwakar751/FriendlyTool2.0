/**
 * Merge PDF Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  MergePdfInputFile,
  MergePdfOptions,
  MergePdfResult,
  MergeValidationResult,
} from './merge.types.js';

export interface IMergeRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
  updateJobStatus(
    jobId: string,
    status: string,
    progress: number,
    resultData?: unknown,
    errorMessage?: string
  ): Promise<void>;
}

export interface IMergeService {
  mergePdf(
    files: Express.Multer.File[] | MergePdfInputFile[],
    options?: MergePdfOptions
  ): Promise<MergePdfResult>;
  validateInputs(files: MergePdfInputFile[]): Promise<MergeValidationResult>;
}
