/**
 * Global Translation Engine - Interfaces
 * Contracts for Translation Repository, Service, and Provider Adapters.
 * Phase 8.4 — Translation Engine
 */

import {
  LanguageInfo,
  TranslationChunk,
  TranslationInputFile,
  TranslationJobRecord,
  TranslationJobStatus,
  TranslationOptions,
  TranslationProcessingHistoryRecord,
  TranslationProvider,
  TranslationResult,
  TranslationUsageRecord,
  TranslationValidationResult,
} from './translation.types.js';

export interface ITranslationRepository {
  createJob(data: Partial<TranslationJobRecord>): Promise<TranslationJobRecord>;
  updateJobStatus(
    jobId: string,
    status: TranslationJobStatus,
    updates?: Partial<TranslationJobRecord>
  ): Promise<TranslationJobRecord | null>;
  createUsageRecord(data: Partial<TranslationUsageRecord>): Promise<TranslationUsageRecord>;
  createHistoryRecord(
    data: Partial<TranslationProcessingHistoryRecord>
  ): Promise<TranslationProcessingHistoryRecord>;
  getJobById(jobId: string): Promise<TranslationJobRecord | null>;
}

export interface ITranslationService {
  validateRequest(
    contentOrFile: string | TranslationInputFile | TranslationInputFile[],
    options: TranslationOptions
  ): Promise<TranslationValidationResult>;

  translate(
    input: string | TranslationInputFile | TranslationInputFile[],
    options: TranslationOptions,
    contextInfo?: { userId?: string; ipAddress?: string; device?: string; browser?: string }
  ): Promise<TranslationResult>;

  detectLanguage(text: string): Promise<LanguageInfo>;

  chunkText(text: string, maxChunkSize?: number, overlap?: number): TranslationChunk[];

  routeProvider(providerName?: string): TranslationProvider;
}

export interface ITranslationProviderAdapter {
  readonly provider: TranslationProvider;
  isAvailable(): Promise<boolean>;
  translate(
    content: string,
    options: TranslationOptions
  ): Promise<{ text: string; promptTokens: number; completionTokens: number }>;
}
