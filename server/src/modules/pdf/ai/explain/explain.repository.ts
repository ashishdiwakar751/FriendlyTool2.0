/**
 * AI PDF Explain Module - Repository
 * Database operations ONLY. Contains NO business logic.
 * Phase 6.18.5 - AI Explain PDF
 */

import { File } from '../../../../models/file.model.js';
import { ProcessingJob } from '../../../../models/processingJob.model.js';
import { History } from '../../../../models/history.model.js';
import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import { IExplainRepository } from './explain.interface.js';

export class ExplainRepository implements IExplainRepository {
  private static instance: ExplainRepository;

  public static getInstance(): ExplainRepository {
    if (!ExplainRepository.instance) {
      ExplainRepository.instance = new ExplainRepository();
    }
    return ExplainRepository.instance;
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

export const explainRepository = ExplainRepository.getInstance();
