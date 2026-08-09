/**
 * AI PDF Notes Generator Module - Interface Specifications
 * Contracts for Repository and Service layers.
 * Phase 6.18.6 - AI Notes Generator
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  NotesInputFile,
  NotesOptions,
  NotesResult,
  NotesValidationResult,
} from './notes.types.js';

export interface INotesRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface INotesService {
  validateInputs(
    file: NotesInputFile,
    options: NotesOptions
  ): Promise<NotesValidationResult>;
  generateNotes(
    file: NotesInputFile,
    options: NotesOptions
  ): Promise<NotesResult>;
}
