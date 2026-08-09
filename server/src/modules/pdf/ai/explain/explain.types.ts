/**
 * AI PDF Explain Module - Types
 * Types and interface data contracts for AI PDF concept explanation.
 * Phase 6.18.5 - AI Explain PDF
 */

import { AIProvider, AITokenUsage } from '../ai.types.js';

export type ExplanationStyle =
  | 'simple'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'technical'
  | 'eli5'
  | 'bullet'
  | 'step-by-step'
  | 'custom';

export type TargetContentType =
  | 'document'
  | 'pages'
  | 'paragraph'
  | 'text'
  | 'technical_term'
  | 'math_expression'
  | 'code_snippet'
  | 'table'
  | 'chart';

export interface ExplainInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface ExplainOptions {
  provider?: AIProvider;
  model?: string;
  style?: ExplanationStyle;
  pages?: string | number[];
  ranges?: string;
  selectedText?: string;
  prompt?: string;
  targetType?: TargetContentType;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface ContentLocationResult {
  extractedText: string;
  referencedPages: number[];
  targetContent: string;
}

export interface ExplainValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
}

export interface ExplainResult {
  explanation: string;
  referencedPages: number[];
  style: ExplanationStyle;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  provider: AIProvider;
  model: string;
  downloadUrl: string;
  downloadUrls: {
    txt: string;
    md: string;
    pdf: string;
  };
  downloadToken: string;
  jobId: string;
  fileId?: string;
  chunksProcessed: number;
  pageCount: number;
}
