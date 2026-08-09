/**
 * PDF OCR Module - Interfaces
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  PdfOcrInputFile,
  PdfOcrOptions,
  PdfOcrResult,
  PdfOcrValidationResult,
} from './pdf-ocr.types.js';

export interface IPdfOcrRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfOcrService {
  validateInputs(
    file: PdfOcrInputFile,
    options: PdfOcrOptions
  ): Promise<PdfOcrValidationResult>;
  processPdfOcr(
    rawFile: Express.Multer.File | PdfOcrInputFile,
    options: PdfOcrOptions
  ): Promise<PdfOcrResult>;
}
