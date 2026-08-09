/**
 * Global OCR Pipeline - Interfaces
 * Contracts for OCR Repository, OCR Service, and Provider Adapters.
 * Phase 8.3 — OCR Pipeline
 */

import { IFile } from '../../../interfaces/file.interface.js';
import {
  OCRConfidenceMetrics,
  OCRExecutionOptions,
  OCRInputFile,
  OCRJobRecord,
  OCRJobStatus,
  OCRPipelineResult,
  OCRProcessingHistoryRecord,
  OCRProvider,
  OCRUsageRecord,
  OCRValidationResult,
} from './ocr.types.js';

export interface IOCRRepository {
  createJob(data: Partial<OCRJobRecord>): Promise<OCRJobRecord>;
  updateJobStatus(jobId: string, status: OCRJobStatus, updates?: Partial<OCRJobRecord>): Promise<OCRJobRecord | null>;
  createUsageRecord(data: Partial<OCRUsageRecord>): Promise<OCRUsageRecord>;
  createProcessingHistory(data: Partial<OCRProcessingHistoryRecord>): Promise<OCRProcessingHistoryRecord>;
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  getJobById(jobId: string): Promise<OCRJobRecord | null>;
}

export interface IOCRService {
  validateInputs(files: OCRInputFile[], options: OCRExecutionOptions): Promise<OCRValidationResult>;
  processPipeline(
    rawFiles: Express.Multer.File[] | OCRInputFile[] | Express.Multer.File | OCRInputFile,
    options: OCRExecutionOptions
  ): Promise<OCRPipelineResult>;
  routeProvider(providerName?: string): OCRProvider;
  aggregateConfidence(confidences: number[]): OCRConfidenceMetrics;
}

export interface IOCRProviderAdapter {
  readonly provider: OCRProvider;
  isAvailable(): Promise<boolean>;
  process(files: OCRInputFile[], options: OCRExecutionOptions): Promise<Partial<OCRPipelineResult>>;
}
