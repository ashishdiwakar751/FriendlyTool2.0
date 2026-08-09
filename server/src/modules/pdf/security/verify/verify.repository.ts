/**
 * PDF Digital Signature Verification Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import { ProcessingJob } from '../../../../models/processingJob.model.js';
import { History } from '../../../../models/history.model.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import { IVerifyRepository } from './verify.interface.js';

export class VerifyRepository implements IVerifyRepository {
  private static instance: VerifyRepository;

  public static getInstance(): VerifyRepository {
    if (!VerifyRepository.instance) {
      VerifyRepository.instance = new VerifyRepository();
    }
    return VerifyRepository.instance;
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

export const verifyRepository = VerifyRepository.getInstance();
