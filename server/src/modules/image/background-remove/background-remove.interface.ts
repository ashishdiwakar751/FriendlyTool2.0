/**
 * Image Background Remove Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  BackgroundRemoveInputFile,
  BackgroundRemoveOptions,
  BackgroundRemoveResult,
  BackgroundRemoveValidationResult,
  IBackgroundRemovalAdapter,
} from './background-remove.types.js';

export interface IBackgroundRemoveRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IBackgroundRemoveService {
  validateInputs(
    file: BackgroundRemoveInputFile,
    options?: BackgroundRemoveOptions
  ): Promise<BackgroundRemoveValidationResult>;
  removeBackground(
    file: Express.Multer.File | BackgroundRemoveInputFile,
    options?: BackgroundRemoveOptions
  ): Promise<BackgroundRemoveResult>;
  registerAdapter(adapter: IBackgroundRemovalAdapter): void;
}
