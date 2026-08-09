/**
 * Image to PDF Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  ImageInputFile,
  ImageToPdfOptions,
  ImageToPdfResult,
  ImageToPdfValidationResult,
} from './image-to-pdf.types.js';

export interface IImageToPdfRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IImageToPdfService {
  validateInputs(
    files: ImageInputFile[],
    options: ImageToPdfOptions
  ): Promise<ImageToPdfValidationResult>;
  convertImagesToPdf(
    rawFiles: (Express.Multer.File | ImageInputFile)[],
    options: ImageToPdfOptions
  ): Promise<ImageToPdfResult>;
}
