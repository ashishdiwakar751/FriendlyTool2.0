/**
 * AI PDF Quiz Generator Module - Repository
 * Database operations ONLY. Contains NO business logic.
 * Phase 6.18.7 - AI Quiz Generator
 */

import { File } from '../../../../models/file.model.js';
import { ProcessingJob } from '../../../../models/processingJob.model.js';
import { History } from '../../../../models/history.model.js';
import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import { IQuizRepository } from './quiz.interface.js';

export class QuizRepository implements IQuizRepository {
  private static instance: QuizRepository;

  public static getInstance(): QuizRepository {
    if (!QuizRepository.instance) {
      QuizRepository.instance = new QuizRepository();
    }
    return QuizRepository.instance;
  }

  /**
   * Insert new output File document into database
   */
  public async createOutputFile(data: Partial<IFile>): Promise<IFile> {
    const fileDoc = new File(data);
    return fileDoc.save();
  }

  /**
   * Insert new ProcessingJob document into database
   */
  public async createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob> {
    const jobDoc = new ProcessingJob(data);
    return jobDoc.save();
  }

  /**
   * Insert new History record into database
   */
  public async createHistoryEntry(data: Partial<IHistory>): Promise<IHistory> {
    const historyDoc = new History(data);
    return historyDoc.save();
  }
}

export const quizRepository = QuizRepository.getInstance();
