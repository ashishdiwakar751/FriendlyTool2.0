/**
 * AI PDF Translator Module - Interface
 * Interface definitions for Repository and Service components.
 * Phase 6.18.3 - AI PDF Translator
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  TranslateInputFile,
  TranslateOptions,
  TranslateResult,
  TranslateValidationResult,
} from './translate.types.js';

export interface ITranslateRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ITranslateService {
  validateInputs(
    file: TranslateInputFile,
    options: TranslateOptions
  ): Promise<TranslateValidationResult>;
  translatePdf(
    file: TranslateInputFile,
    options: TranslateOptions
  ): Promise<TranslateResult>;
}
