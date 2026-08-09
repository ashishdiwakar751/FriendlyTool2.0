/**
 * PDF Digital Signature Verification - Interfaces
 */

import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  VerifyPdfInputFile,
  VerifyPdfOptions,
  VerifyValidationResult,
  VerifyPdfResult,
  VerifiedSignatureDetail,
  VerificationReport,
} from './verify.types.js';

export interface IVerifyRepository {
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IVerifyService {
  validateInput(file: VerifyPdfInputFile): Promise<VerifyValidationResult>;
  verifyPdf(
    rawFile: Express.Multer.File | VerifyPdfInputFile,
    options?: VerifyPdfOptions
  ): Promise<VerifyPdfResult>;
  extractSignatures(pdfBuffer: Buffer): Promise<VerifiedSignatureDetail[]>;
  generateVerificationReport(signatures: VerifiedSignatureDetail[]): VerificationReport;
}
