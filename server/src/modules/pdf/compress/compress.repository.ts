/**
 * Compress PDF Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import mongoose from 'mongoose';
import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { History } from '../../../models/history.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { ICompressRepository } from './compress.interface.js';

export class CompressRepository implements ICompressRepository {
  private static instance: CompressRepository;

  public static getInstance(): CompressRepository {
    if (!CompressRepository.instance) {
      CompressRepository.instance = new CompressRepository();
    }
    return CompressRepository.instance;
  }

  /**
   * Insert new compressed output File document into MongoDB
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
      console.warn('[CompressRepository] DB save failed, returning in-memory record:', e);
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
    fileCache.set((result._id).toString(), result);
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
      console.warn('[CompressRepository] DB job save failed, returning in-memory job:', e);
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
      console.warn('[CompressRepository] DB history save failed, ignoring:', e);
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
}

export const compressRepository = CompressRepository.getInstance();
