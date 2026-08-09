/**
 * PDF Redaction Tool - Interfaces
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  RedactPdfInputFile,
  RedactPdfOptions,
  RedactPdfResult,
  RedactionValidationResult,
} from './redact.types.js';

export interface IRedactRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IRedactService {
  validateInput(
    file: RedactPdfInputFile,
    options: RedactPdfOptions
  ): Promise<RedactionValidationResult>;
  redactPdf(
    rawFile: Express.Multer.File | RedactPdfInputFile,
    options: RedactPdfOptions
  ): Promise<RedactPdfResult>;
}
