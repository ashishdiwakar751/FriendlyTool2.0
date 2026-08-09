/**
 * Delete Pages PDF Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  DeletePdfInputFile,
  DeletePdfOptions,
  DeletePdfResult,
  DeleteValidationResult,
} from './delete.types.js';

export interface IDeleteRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IDeleteService {
  validateInputs(
    file: DeletePdfInputFile,
    options: DeletePdfOptions
  ): Promise<DeleteValidationResult>;
  deletePages(
    rawFile: Express.Multer.File | DeletePdfInputFile,
    options: DeletePdfOptions
  ): Promise<DeletePdfResult>;
}
