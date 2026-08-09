/**
 * AI PDF Summarizer Module - Repository
 * Database operations ONLY. Contains NO business logic.
 * Phase 6.18.2 - AI PDF Summarizer
 */

import { File } from '../../../../models/file.model.js';
import { ProcessingJob } from '../../../../models/processingJob.model.js';
import { History } from '../../../../models/history.model.js';
import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import { ISummarizeRepository } from './summarize.interface.js';

export class SummarizeRepository implements ISummarizeRepository {
  private static instance: SummarizeRepository;

  public static getInstance(): SummarizeRepository {
    if (!SummarizeRepository.instance) {
      SummarizeRepository.instance = new SummarizeRepository();
    }
    return SummarizeRepository.instance;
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

export const summarizeRepository = SummarizeRepository.getInstance();
