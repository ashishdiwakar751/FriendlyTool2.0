/**
 * Global Summarization Engine - Types & Interfaces
 * Platform-wide centralized summarization service supporting text, PDF, image,
 * OCR, AI assistant, video, and audio input sources.
 * Phase 8.5 — Summarization Engine
 */

import { AITokenUsage } from '../ai.types.js';

export type SummarizationProvider =
  | 'gemini'
  | 'openai'
  | 'claude'
  | 'azure'
  | 'openrouter'
  | 'local'
  | (string & {});

export type SummaryType =
  | 'short'
  | 'medium'
  | 'detailed'
  | 'executive'
  | 'bullet_points'
  | 'key_takeaways'
  | 'chapter_wise'
  | 'research_summary'
  | 'custom'
  | (string & {});

export type SummarizationSource =
  | 'text'
  | 'document'
  | 'pdf'
  | 'image'
  | 'ocr'
  | 'assistant'
  | 'video'
  | 'audio'
  | (string & {});

export type SummarizationJobStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'retrying';

export interface SummarizationChunk {
  id: string;
  index: number;
  totalChunks: number;
  text: string;
  summaryText?: string;
  startChar: number;
  endChar: number;
  tokenCount: number;
}

export interface SummarizationOptions {
  summaryType?: SummaryType;
  provider?: SummarizationProvider;
  model?: string;
  fallbackProviders?: SummarizationProvider[];
  source?: SummarizationSource;
  customPrompt?: string;
  targetLength?: 'short' | 'medium' | 'long' | number;
  preserveFormatting?: boolean; // Retain markdown / headings / structure
  enableHierarchical?: boolean; // Multi-pass tree summarization for long docs
  chunkSize?: number;           // Tokens/characters per chunk
  chunkOverlap?: number;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  maxRetries?: number;
  enableStreaming?: boolean;
  outputFilename?: string;
  exportFormat?: 'markdown' | 'text' | 'json' | 'pdf';
}

export interface SummarizationInputFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface SummarizationJobRecord {
  jobId: string;
  userId?: string | null;
  source: SummarizationSource;
  provider: SummarizationProvider;
  model: string;
  summaryType: SummaryType;
  status: SummarizationJobStatus;
  progress: number;
  totalChunks: number;
  processedChunks: number;
  tokenUsage: AITokenUsage;
  startedAt: Date;
  completedAt?: Date | null;
  error?: string | null;
  options?: Record<string, unknown> | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SummarizationUsageRecord {
  provider: SummarizationProvider;
  model: string;
  summaryType: SummaryType;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  status: 'completed' | 'failed';
  userId?: string | null;
  error?: string | null;
  createdAt?: Date;
}

export interface SummarizationProcessingHistoryRecord {
  userId?: string | null;
  toolName: string;
  source: SummarizationSource;
  provider: SummarizationProvider;
  model: string;
  summaryType: SummaryType;
  inputCharCount: number;
  outputCharCount: number;
  processingTimeMs: number;
  tokenUsage: AITokenUsage;
  outputSummary?: string | null;
  downloadUrl?: string | null;
  ipAddress?: string | null;
  device?: string | null;
  browser?: string | null;
  createdAt?: Date;
}

export interface SummarizationResult {
  jobId?: string;
  summary: string;
  summaryType: SummaryType;
  provider: SummarizationProvider;
  model: string;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  metadata: {
    source: SummarizationSource;
    inputCharCount: number;
    outputCharCount: number;
    totalChunks: number;
    hierarchicalPasses: number;
    formattingPreserved: boolean;
    fileSize?: number;
    originalFilename?: string;
  };
  downloadUrl?: string;
  signedDownloadToken?: string;
  chunks?: SummarizationChunk[];
}

export interface SummarizationValidationResult {
  isValid: boolean;
  errors: string[];
}
