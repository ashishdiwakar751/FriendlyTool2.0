/**
 * Lock PDF (Password Protection) - Interfaces
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  LockPdfInputFile,
  LockPdfOptions,
  LockPdfResult,
  LockValidationResult,
} from './lock.types.js';

export interface ILockRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ILockService {
  validateInputs(file: LockPdfInputFile, options: LockPdfOptions): Promise<LockValidationResult>;
  lockPdf(file: LockPdfInputFile | Express.Multer.File, options: LockPdfOptions): Promise<LockPdfResult>;
}
