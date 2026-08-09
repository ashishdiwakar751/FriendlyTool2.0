import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { TextToPdfInputFile, TextToPdfOptions, TextToPdfResult } from './text-to-pdf.types.js';

export interface ITextToPdfRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ITextToPdfService {
  convertTextToPdf(
    rawFile?: Express.Multer.File | TextToPdfInputFile,
    options?: TextToPdfOptions
  ): Promise<TextToPdfResult>;
}
