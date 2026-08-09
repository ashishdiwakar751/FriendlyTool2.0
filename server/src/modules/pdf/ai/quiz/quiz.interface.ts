/**
 * AI PDF Quiz Generator Module - Interface Specifications
 * Contracts for Repository and Service layers.
 * Phase 6.18.7 - AI Quiz Generator
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  QuizInputFile,
  QuizOptions,
  QuizResult,
  QuizValidationResult,
} from './quiz.types.js';

export interface IQuizRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IQuizService {
  validateInputs(
    file: QuizInputFile,
    options: QuizOptions
  ): Promise<QuizValidationResult>;
  generateQuiz(
    file: QuizInputFile,
    options: QuizOptions
  ): Promise<QuizResult>;
}
