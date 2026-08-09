/**
 * Searchable PDF Module - Repository
 * Database access ONLY. Contains NO business logic.
 * Phase 6.17.4 - Searchable PDF
 */

import { File } from '../../../../models/file.model.js';
import { ProcessingJob } from '../../../../models/processingJob.model.js';
import { History } from '../../../../models/history.model.js';
import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import { ISearchablePdfRepository } from './searchable-pdf.interface.js';

export class SearchablePdfRepository implements ISearchablePdfRepository {
  private static instance: SearchablePdfRepository;

  public static getInstance(): SearchablePdfRepository {
    if (!SearchablePdfRepository.instance) {
      SearchablePdfRepository.instance = new SearchablePdfRepository();
    }
    return SearchablePdfRepository.instance;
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

export const searchablePdfRepository = SearchablePdfRepository.getInstance();
