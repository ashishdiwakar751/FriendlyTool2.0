import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { HtmlToPdfInputFile, HtmlToPdfOptions, HtmlToPdfResult } from './html-to-pdf.types.js';

export interface IHtmlToPdfRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IHtmlToPdfService {
  convertHtmlToPdf(
    rawFile?: Express.Multer.File | HtmlToPdfInputFile,
    options?: HtmlToPdfOptions
  ): Promise<HtmlToPdfResult>;
}
