/**
 * Merge PDF Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { History } from '../../../models/history.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { IMergeRepository } from './merge.interface.js';

export class MergeRepository implements IMergeRepository {
  private static instance: MergeRepository;

  public static getInstance(): MergeRepository {
    if (!MergeRepository.instance) {
      MergeRepository.instance = new MergeRepository();
    }
    return MergeRepository.instance;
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

  /**
   * Update existing ProcessingJob document status and metrics
   */
  public async updateJobStatus(
    jobId: string,
    status: string,
    progress: number,
    resultData?: unknown,
    errorMessage?: string
  ): Promise<void> {
    const updatePayload: Record<string, unknown> = {
      status,
      progress,
      updatedAt: new Date(),
    };

    if (resultData !== undefined) {
      updatePayload.resultData = resultData;
    }
    if (errorMessage !== undefined) {
      updatePayload.errorMessage = errorMessage;
    }
    if (status === 'completed' || status === 'failed') {
      updatePayload.completedAt = new Date();
    }

    await ProcessingJob.findByIdAndUpdate(jobId, updatePayload);
  }
}

export const mergeRepository = MergeRepository.getInstance();
