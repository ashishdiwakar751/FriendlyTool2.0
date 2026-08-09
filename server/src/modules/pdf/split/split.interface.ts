/**
 * Split PDF Tool - Interface Definitions
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  SplitPdfInputFile,
  SplitPdfOptions,
  SplitPdfResult,
  SplitValidationResult,
  SplitMode,
  PageRange,
} from './split.types.js';

export interface ISplitRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ISplitService {
  validateInputs(
    file: SplitPdfInputFile,
    mode: SplitMode,
    ranges?: string | PageRange[],
    pages?: string | number[]
  ): Promise<SplitValidationResult>;
  splitPdf(
    rawFile: Express.Multer.File | SplitPdfInputFile,
    options: SplitPdfOptions
  ): Promise<SplitPdfResult>;
}
