/**
 * Searchable PDF Module - Interfaces
 * Phase 6.17.4 - Searchable PDF
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  SearchablePdfInputFile,
  SearchablePdfOptions,
  SearchablePdfValidationResult,
  SearchablePdfResult,
} from './searchable-pdf.types.js';

export interface ISearchablePdfRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ISearchablePdfService {
  validateInputs(
    fileOrFiles: SearchablePdfInputFile | SearchablePdfInputFile[],
    options: SearchablePdfOptions
  ): Promise<SearchablePdfValidationResult>;

  processSearchablePdf(
    fileOrFiles: SearchablePdfInputFile | SearchablePdfInputFile[],
    options: SearchablePdfOptions
  ): Promise<SearchablePdfResult>;
}
