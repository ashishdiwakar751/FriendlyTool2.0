/**
 * AI PDF Explain Module - Interface Specifications
 * Contracts for Repository and Service layers.
 * Phase 6.18.5 - AI Explain PDF
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  ExplainInputFile,
  ExplainOptions,
  ExplainResult,
  ExplainValidationResult,
} from './explain.types.js';

export interface IExplainRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IExplainService {
  validateInputs(
    file: ExplainInputFile,
    options: ExplainOptions
  ): Promise<ExplainValidationResult>;
  explainPdf(
    file: ExplainInputFile,
    options: ExplainOptions
  ): Promise<ExplainResult>;
}
