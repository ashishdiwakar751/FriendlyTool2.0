import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { PdfToHtmlInputFile, PdfToHtmlOptions, PdfToHtmlResult } from './pdf-to-html.types.js';

export interface IPdfToHtmlRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToHtmlService {
  convertPdfToHtml(
    rawFile: Express.Multer.File | PdfToHtmlInputFile,
    options?: PdfToHtmlOptions
  ): Promise<PdfToHtmlResult>;
}
