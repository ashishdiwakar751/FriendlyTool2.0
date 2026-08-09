/**
 * Compress PDF Tool - Service & Repository Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  CompressPdfInputFile,
  CompressPdfOptions,
  CompressPdfResult,
  CompressValidationResult,
} from './compress.types.js';

export interface ICompressRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ICompressService {
  validateInputs(
    file: CompressPdfInputFile,
    compressionLevel?: string
  ): Promise<CompressValidationResult>;

  compressPdf(
    rawFile: Express.Multer.File | CompressPdfInputFile,
    options?: CompressPdfOptions
  ): Promise<CompressPdfResult>;
}
