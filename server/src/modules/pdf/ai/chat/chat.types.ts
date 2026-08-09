/**
 * AI PDF Chat Module - Types
 * Types and interface data contracts for AI PDF conversational interface.
 * Phase 6.18.4 - AI Chat with PDF
 */

import { AIProvider, AITokenUsage } from '../ai.types.js';

export interface ChatInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface ChatOptions {
  provider?: AIProvider;
  model?: string;
  question: string;
  conversationId?: string;
  systemPrompt?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  customFilename?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  referencedPages?: number[];
  tokenUsage?: AITokenUsage;
}

export interface PDFPageChunk {
  pageNumber: number;
  text: string;
  tokenCount: number;
  embedding?: number[];
}

export interface ChatSession {
  conversationId: string;
  userId?: string;
  documentText: string;
  pageChunks: PDFPageChunk[];
  messages: ChatMessage[];
  provider: AIProvider;
  model?: string;
  systemPrompt?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContextRetrievalResult {
  relevantChunks: PDFPageChunk[];
  referencedPages: number[];
  contextText: string;
}

export interface ChatValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
}

export interface ChatResult {
  answer: string;
  conversationId: string;
  referencedPages: number[];
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  provider: AIProvider;
  model: string;
  jobId: string;
  fileId?: string;
  downloadToken?: string;
  historyCount: number;
}
