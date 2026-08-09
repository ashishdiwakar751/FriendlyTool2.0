import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { PdfToTextInputFile, PdfToTextOptions, PdfToTextResult } from './pdf-to-text.types.js';

export interface IPdfToTextRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToTextService {
  extractText(
    rawFile: Express.Multer.File | PdfToTextInputFile,
    options?: PdfToTextOptions
  ): Promise<PdfToTextResult>;
}
