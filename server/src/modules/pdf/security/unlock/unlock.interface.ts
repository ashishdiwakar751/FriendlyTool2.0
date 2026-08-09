/**
 * Unlock PDF (Password Removal) - Interfaces
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  UnlockPdfInputFile,
  UnlockPdfOptions,
  UnlockPdfResult,
  UnlockValidationResult,
} from './unlock.types.js';

export interface IUnlockRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IUnlockService {
  validateInputs(file: UnlockPdfInputFile, options: UnlockPdfOptions): Promise<UnlockValidationResult>;
  unlockPdf(file: UnlockPdfInputFile | Express.Multer.File, options: UnlockPdfOptions): Promise<UnlockPdfResult>;
}
