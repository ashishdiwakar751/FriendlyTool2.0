/**
 * PDF to Excel (XLSX) Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  PdfToExcelInputFile,
  PdfToExcelOptions,
  PdfToExcelResult,
  PdfToExcelValidationResult,
} from './pdf-to-excel.types.js';

export interface IPdfToExcelRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToExcelService {
  validateInputs(
    file: PdfToExcelInputFile,
    options: PdfToExcelOptions
  ): Promise<PdfToExcelValidationResult>;
  convertPdfToExcel(
    file: Express.Multer.File | PdfToExcelInputFile,
    options?: PdfToExcelOptions
  ): Promise<PdfToExcelResult>;
}
