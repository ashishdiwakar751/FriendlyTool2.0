/**
 * Word (DOCX) to PDF Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  WordToPdfInputFile,
  WordToPdfOptions,
  WordToPdfResult,
  WordToPdfValidationResult,
} from './word-to-pdf.types.js';

export interface IWordToPdfRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IWordToPdfService {
  validateInputs(
    file: WordToPdfInputFile,
    options: WordToPdfOptions
  ): Promise<WordToPdfValidationResult>;
  convertWordToPdf(
    file: Express.Multer.File | WordToPdfInputFile,
    options?: WordToPdfOptions
  ): Promise<WordToPdfResult>;
}
