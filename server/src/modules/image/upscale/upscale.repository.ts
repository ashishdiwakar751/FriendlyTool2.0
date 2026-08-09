/**
 * Image AI Upscale Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { History } from '../../../models/history.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { IUpscaleImageRepository } from './upscale.interface.js';

export class UpscaleImageRepository implements IUpscaleImageRepository {
  private static instance: UpscaleImageRepository;

  public static getInstance(): UpscaleImageRepository {
    if (!UpscaleImageRepository.instance) {
      UpscaleImageRepository.instance = new UpscaleImageRepository();
    }
    return UpscaleImageRepository.instance;
  }

  /**
   * Insert new upscaled image File document into MongoDB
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

export const upscaleImageRepository = UpscaleImageRepository.getInstance();
