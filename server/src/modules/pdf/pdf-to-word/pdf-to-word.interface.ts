/**
 * PDF to Word (DOCX) Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  PdfToWordInputFile,
  PdfToWordOptions,
  PdfToWordResult,
  PdfToWordValidationResult,
} from './pdf-to-word.types.js';

export interface IPdfToWordRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToWordService {
  validateInputs(
    file: PdfToWordInputFile,
    options: PdfToWordOptions
  ): Promise<PdfToWordValidationResult>;
  convertPdfToWord(
    rawFile: Express.Multer.File | PdfToWordInputFile,
    options: PdfToWordOptions
  ): Promise<PdfToWordResult>;
}
