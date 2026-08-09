/**
 * PowerPoint (PPTX) to PDF Converter Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  PowerPointToPdfInputFile,
  PowerPointToPdfOptions,
  PowerPointToPdfResult,
  PowerPointToPdfValidationResult,
} from './powerpoint-to-pdf.types.js';

export interface IPowerPointToPdfRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPowerPointToPdfService {
  validateInputs(
    file: PowerPointToPdfInputFile,
    options: PowerPointToPdfOptions
  ): Promise<PowerPointToPdfValidationResult>;
  convertPowerPointToPdf(
    file: Express.Multer.File | PowerPointToPdfInputFile,
    options?: PowerPointToPdfOptions
  ): Promise<PowerPointToPdfResult>;
}
