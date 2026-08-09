/**
 * Image Background Change Tool - Interfaces
 */

import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import {
  BackgroundChangeInputFile,
  BackgroundChangeOptions,
  BackgroundChangeResult,
  BackgroundChangeValidationResult,
  IBackgroundChangeAdapter,
} from './background-change.types.js';

export interface IBackgroundChangeRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IBackgroundChangeService {
  validateInputs(
    file: BackgroundChangeInputFile,
    options?: BackgroundChangeOptions,
    bgFile?: BackgroundChangeInputFile
  ): Promise<BackgroundChangeValidationResult>;
  changeBackground(
    file: Express.Multer.File | BackgroundChangeInputFile,
    options?: BackgroundChangeOptions,
    bgFile?: Express.Multer.File | BackgroundChangeInputFile
  ): Promise<BackgroundChangeResult>;
  registerAdapter(adapter: IBackgroundChangeAdapter): void;
}
