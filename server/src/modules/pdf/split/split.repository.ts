/**
 * Split PDF Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { History } from '../../../models/history.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { ISplitRepository } from './split.interface.js';

export class SplitRepository implements ISplitRepository {
  private static instance: SplitRepository;

  public static getInstance(): SplitRepository {
    if (!SplitRepository.instance) {
      SplitRepository.instance = new SplitRepository();
    }
    return SplitRepository.instance;
  }

  /**
   * Insert new output File document into MongoDB
   */
  public async createOutputFile(data: Partial<IFile>): Promise<IFile> {
    const fileDoc = new File(data);
    return fileDoc.save();
  }

  /**
   * Insert new ProcessingJob document into MongoDB
   */
  public async createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob> {
    const jobDoc = new ProcessingJob(data);
    return jobDoc.save();
  }

  /**
   * Insert new History record into MongoDB
   */
  public async createHistoryEntry(data: Partial<IHistory>): Promise<IHistory> {
    const historyDoc = new History(data);
    return historyDoc.save();
  }
}

export const splitRepository = SplitRepository.getInstance();
