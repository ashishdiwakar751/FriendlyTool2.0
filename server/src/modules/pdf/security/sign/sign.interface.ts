/**
 * PDF Digital Signature - Interfaces
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  SignPdfInputFile,
  CertificateInputFile,
  SignPdfOptions,
  SignValidationResult,
  SignPdfResult,
  SafeCertificateMetadata,
} from './sign.types.js';

export interface ISignRepository {
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface ISignService {
  validateInputs(
    file: SignPdfInputFile,
    certFile: CertificateInputFile,
    options: SignPdfOptions
  ): Promise<SignValidationResult>;
  signPdf(
    rawPdfFile: Express.Multer.File | SignPdfInputFile,
    rawCertFile: Express.Multer.File | CertificateInputFile,
    options: SignPdfOptions
  ): Promise<SignPdfResult>;
  extractCertificateMetadata(
    certBuffer: Buffer,
    password?: string
  ): Promise<SafeCertificateMetadata>;
}
