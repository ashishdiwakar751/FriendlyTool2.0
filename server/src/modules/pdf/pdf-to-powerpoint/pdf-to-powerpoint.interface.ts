/**
 * PDF to PowerPoint (PPTX) Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  PdfToPowerPointInputFile,
  PdfToPowerPointOptions,
  PdfToPowerPointResult,
  PdfToPowerPointValidationResult,
} from './pdf-to-powerpoint.types.js';

export interface IPdfToPowerPointRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToPowerPointService {
  validateInputs(
    file: PdfToPowerPointInputFile,
    options: PdfToPowerPointOptions
  ): Promise<PdfToPowerPointValidationResult>;
  convertPdfToPowerPoint(
    file: Express.Multer.File | PdfToPowerPointInputFile,
    options?: PdfToPowerPointOptions
  ): Promise<PdfToPowerPointResult>;
}
