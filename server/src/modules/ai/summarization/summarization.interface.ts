/**
 * Global Summarization Engine - Interfaces
 * Contracts for Repository, Service, and Provider Adapters.
 * Phase 8.5 — Summarization Engine
 */

import { AIStreamChunk } from '../ai.types.js';
import {
  SummarizationChunk,
  SummarizationInputFile,
  SummarizationJobRecord,
  SummarizationJobStatus,
  SummarizationOptions,
  SummarizationProcessingHistoryRecord,
  SummarizationProvider,
  SummarizationResult,
  SummarizationUsageRecord,
  SummarizationValidationResult,
} from './summarization.types.js';

export interface ISummarizationRepository {
  createJob(data: Partial<SummarizationJobRecord>): Promise<SummarizationJobRecord>;
  updateJobStatus(
    jobId: string,
    status: SummarizationJobStatus,
    updates?: Partial<SummarizationJobRecord>
  ): Promise<SummarizationJobRecord | null>;
  createUsageRecord(data: Partial<SummarizationUsageRecord>): Promise<SummarizationUsageRecord>;
  createHistoryRecord(
    data: Partial<SummarizationProcessingHistoryRecord>
  ): Promise<SummarizationProcessingHistoryRecord>;
  getJobById(jobId: string): Promise<SummarizationJobRecord | null>;
}

export interface ISummarizationService {
  validateRequest(
    contentOrFile: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions
  ): Promise<SummarizationValidationResult>;

  summarize(
    input: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions,
    contextInfo?: { userId?: string; ipAddress?: string; device?: string; browser?: string }
  ): Promise<SummarizationResult>;

  streamSummarize(
    input: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions
  ): AsyncIterable<AIStreamChunk>;

  chunkText(text: string, maxChunkTokens?: number, overlapTokens?: number): SummarizationChunk[];

  routeProvider(providerName?: string): SummarizationProvider;
}

export interface ISummarizationProviderAdapter {
  readonly provider: SummarizationProvider;
  isAvailable(): Promise<boolean>;
  summarize(
    content: string,
    options: SummarizationOptions
  ): Promise<{ summary: string; promptTokens: number; completionTokens: number }>;
}
