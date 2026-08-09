/**
 * AI PDF Summarizer Module - Interface
 * Interface definitions for Repository and Service components.
 * Phase 6.18.2 - AI PDF Summarizer
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  SummarizeInputFile,
  SummarizeOptions,
  SummarizeResult,
  SummarizeValidationResult,
} from './summarize.types.js';

export interface ISummarizeRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ISummarizeService {
  validateInputs(
    file: SummarizeInputFile,
    options: SummarizeOptions
  ): Promise<SummarizeValidationResult>;
  summarizePdf(
    file: SummarizeInputFile,
    options: SummarizeOptions
  ): Promise<SummarizeResult>;
}
