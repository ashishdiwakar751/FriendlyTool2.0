/**
 * PDF to Excel (XLSX) Converter Tool - Repository
 * Database access ONLY. Contains NO business logic.
 */

import mongoose from 'mongoose';
import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { History } from '../../../models/history.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { IPdfToExcelRepository } from './pdf-to-excel.interface.js';

export class PdfToExcelRepository implements IPdfToExcelRepository {
  private static instance: PdfToExcelRepository;

  public static getInstance(): PdfToExcelRepository {
    if (!PdfToExcelRepository.instance) {
      PdfToExcelRepository.instance = new PdfToExcelRepository();
    }
    return PdfToExcelRepository.instance;
  }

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
      console.warn('[PdfToExcelRepository] DB save failed, returning in-memory record:', e);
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

  public async createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob> {
    try {
      if (mongoose.connection.readyState === 1) {
        const jobDoc = new ProcessingJob(data);
        return await jobDoc.save();
      }
    } catch (e) {
      console.warn('[PdfToExcelRepository] DB job save failed, returning in-memory job:', e);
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

  public async createHistoryEntry(data: Partial<IHistory>): Promise<IHistory> {
    try {
      if (mongoose.connection.readyState === 1) {
        const historyDoc = new History(data);
        return await historyDoc.save();
      }
    } catch (e) {
      console.warn('[PdfToExcelRepository] DB history save failed, ignoring:', e);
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

export const pdfToExcelRepository = PdfToExcelRepository.getInstance();
