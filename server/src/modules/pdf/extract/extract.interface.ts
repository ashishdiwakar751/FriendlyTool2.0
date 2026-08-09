/**
 * Extract Pages PDF Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  ExtractPdfInputFile,
  ExtractPdfOptions,
  ExtractPdfResult,
  ExtractValidationResult,
} from './extract.types.js';

export interface IExtractRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IExtractService {
  validateInputs(
    file: ExtractPdfInputFile,
    options: ExtractPdfOptions
  ): Promise<ExtractValidationResult>;
  extractPages(
    rawFile: Express.Multer.File | ExtractPdfInputFile,
    options: ExtractPdfOptions
  ): Promise<ExtractPdfResult>;
}
