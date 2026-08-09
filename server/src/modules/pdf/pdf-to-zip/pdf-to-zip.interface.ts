import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { PdfToZipInputFile, PdfToZipOptions, PdfToZipResult } from './pdf-to-zip.types.js';

export interface IPdfToZipRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IPdfToZipService {
  bundlePdfsToZip(
    files: (Express.Multer.File | PdfToZipInputFile)[],
    options?: PdfToZipOptions
  ): Promise<PdfToZipResult>;
}
