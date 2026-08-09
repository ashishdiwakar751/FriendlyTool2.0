/**
 * Global Translation Engine - Types & Interfaces
 * Centralized platform-wide translation service types supporting PDF, Image,
 * OCR, AI Assistant, Audio, Video, and standalone text documents.
 * Phase 8.4 — Translation Engine
 */

import { AITokenUsage } from '../ai.types.js';

export type TranslationProvider =
  | 'gemini'
  | 'openai'
  | 'claude'
  | 'azure'
  | 'openrouter'
  | 'local'
  | (string & {});

export type TranslationSource =
  | 'text'
  | 'document'
  | 'pdf'
  | 'image'
  | 'ocr'
  | 'assistant'
  | 'video'
  | 'audio'
  | (string & {});

export type TranslationJobStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'retrying';

export interface TranslationGlossary {
  terms: Record<string, string>;
  caseSensitive?: boolean;
  preserveCaps?: boolean;
}

export interface TranslationChunk {
  id: string;
  index: number;
  totalChunks: number;
  text: string;
  translatedText?: string;
  startChar: number;
  endChar: number;
  tokenCount: number;
}

export interface TranslationOptions {
  sourceLanguage?: string; // 'auto' or explicit language code/name
  targetLanguage: string;  // Required target language
  provider?: TranslationProvider;
  model?: string;
  fallbackProviders?: TranslationProvider[];
  source?: TranslationSource;
  glossary?: TranslationGlossary | Record<string, string>;
  preserveTerminology?: boolean;
  preserveFormatting?: boolean; // Markdown/HTML structure retention
  chunkSize?: number;           // Character/token limit per chunk
  chunkOverlap?: number;
  contextWindow?: string;       // Background/domain context
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  maxRetries?: number;
  enableStreaming?: boolean;
  outputFilename?: string;
  exportFormat?: 'text' | 'json' | 'markdown' | 'pdf' | 'docx';
}

export interface TranslationInputFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface TranslationJobRecord {
  jobId: string;
  userId?: string | null;
  source: TranslationSource;
  provider: TranslationProvider;
  model: string;
  sourceLanguage: string;
  targetLanguage: string;
  status: TranslationJobStatus;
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

export interface TranslationUsageRecord {
  provider: TranslationProvider;
  model: string;
  sourceLanguage: string;
  targetLanguage: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  status: 'completed' | 'failed';
  userId?: string | null;
  error?: string | null;
  createdAt?: Date;
}

export interface TranslationProcessingHistoryRecord {
  userId?: string | null;
  toolName: string;
  source: TranslationSource;
  provider: TranslationProvider;
  model: string;
  sourceLanguage: string;
  targetLanguage: string;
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

export interface TranslationResult {
  jobId?: string;
  sourceLanguage: string;
  targetLanguage: string;
  translatedContent: string;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  provider: TranslationProvider;
  model: string;
  metadata: {
    source: TranslationSource;
    detectedLanguage?: string;
    isRTL: boolean;
    unicodeSupported: boolean;
    totalChunks: number;
    formattingPreserved: boolean;
    glossaryTermsApplied: number;
    fileSize?: number;
    originalFilename?: string;
  };
  downloadUrl?: string;
  signedDownloadToken?: string;
  chunks?: TranslationChunk[];
}

export interface TranslationValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface LanguageInfo {
  code: string;
  name: string;
  nativeName: string;
  isRTL: boolean;
  script?: string;
}
