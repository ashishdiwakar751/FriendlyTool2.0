/**
 * PDF to Image Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  PdfToImageInputFile,
  PdfToImageOptions,
  PdfToImageResult,
  PdfToImageValidationResult,
} from './pdf-to-image.types.js';

export interface IPdfToImageRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToImageService {
  validateInputs(
    file: PdfToImageInputFile,
    options: PdfToImageOptions
  ): Promise<PdfToImageValidationResult>;
  convertPdfToImage(
    rawFile: Express.Multer.File | PdfToImageInputFile,
    options: PdfToImageOptions
  ): Promise<PdfToImageResult>;
}
