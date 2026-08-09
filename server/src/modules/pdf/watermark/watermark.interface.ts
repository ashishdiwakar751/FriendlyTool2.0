/**
 * Watermark PDF Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  InputPdfFile,
  WatermarkPdfOptions,
  WatermarkPdfResult,
  WatermarkValidationResult,
} from './watermark.types.js';

export interface IWatermarkRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IWatermarkService {
  validateInputs(
    pdfFile: InputPdfFile,
    options: WatermarkPdfOptions
  ): Promise<WatermarkValidationResult>;
  applyWatermark(
    pdfFile: Express.Multer.File | InputPdfFile,
    options: WatermarkPdfOptions
  ): Promise<WatermarkPdfResult>;
}
