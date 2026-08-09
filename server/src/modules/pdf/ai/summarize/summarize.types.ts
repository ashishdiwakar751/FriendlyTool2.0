/**
 * AI PDF Summarizer Module - Types
 * Type definitions for AI-powered PDF summarization.
 * Phase 6.18.2 - AI PDF Summarizer
 */

import { AIProvider, AITokenUsage } from '../ai.types.js';

export type SummaryType =
  | 'short'
  | 'medium'
  | 'detailed'
  | 'executive'
  | 'bullet'
  | 'chapter'
  | 'key-takeaways'
  | 'custom';

export interface SummarizeInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size?: number;
}

export interface SummarizeOptions {
  provider?: AIProvider;
  model?: string;
  summaryType?: SummaryType;
  language?: string;
  customPrompt?: string;
  content?: string;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface SummarizeDownloadUrls {
  txt: string;
  md: string;
  pdf: string;
}

export interface SummarizeResult {
  jobId: string;
  fileId: string;
  filename: string;
  summary: string;
  summaryType: SummaryType;
  language: string;
  provider: AIProvider;
  model: string;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  downloadUrl: string;
  downloadUrls?: SummarizeDownloadUrls;
  downloadToken: string;
  chunksProcessed?: number;
  pageCount?: number;
}

export interface SummarizeValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
  textLength?: number;
}
