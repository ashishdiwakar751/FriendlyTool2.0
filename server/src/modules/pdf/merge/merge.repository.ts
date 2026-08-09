/**
 * Merge PDF Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import mongoose from 'mongoose';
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
    let result: IFile;
    try {
      if (mongoose.connection.readyState === 1) {
        const fileDoc = new File(data);
        result = await fileDoc.save();
      } else {
        const mockId = new mongoose.Types.ObjectId();
        result = {
          _id: mockId,
          id: mockId.toString(),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as IFile;
      }
    } catch (e) {
      console.warn('[MergeRepository] DB save failed, returning in-memory record:', e);
      const mockId = new mongoose.Types.ObjectId();
      result = {
        _id: mockId,
        id: mockId.toString(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as IFile;
    }
    const { fileCache } = await import('../../file/service/file-cache.service.js');
    fileCache.set((result._id || mockId).toString(), result);
    return result;
  }

  /**
   * Insert new ProcessingJob document into MongoDB
   */
  public async createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob> {
    try {
      if (mongoose.connection.readyState === 1) {
        const jobDoc = new ProcessingJob(data);
        return await jobDoc.save();
      }
    } catch (e) {
      console.warn('[MergeRepository] DB job save failed, returning in-memory job:', e);
    }
    const mockId = new mongoose.Types.ObjectId();
    return {
      _id: mockId,
      id: mockId.toString(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as unknown as IProcessingJob;
  }

  /**
   * Insert new History record into MongoDB
   */
  public async createHistoryEntry(data: Partial<IHistory>): Promise<IHistory> {
    try {
      if (mongoose.connection.readyState === 1) {
        const historyDoc = new History(data);
        return await historyDoc.save();
      }
    } catch (e) {
      console.warn('[MergeRepository] DB history save failed, ignoring:', e);
    }
    const mockId = new mongoose.Types.ObjectId();
    return {
      _id: mockId,
      id: mockId.toString(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as unknown as IHistory;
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
    try {
      if (mongoose.connection.readyState !== 1) return;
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
    } catch (e) {
      console.warn('[MergeRepository] DB updateJobStatus failed:', e);
    }
  }
}

export const mergeRepository = MergeRepository.getInstance();

