/**
 * Global Document Chat Engine - Types & Interfaces
 * Centralized conversational AI engine supporting multi-turn dialogue,
 * document context retrieval, chunking, citation generation, streaming,
 * session persistence, and vector-search compatibility.
 * Phase 8.6 — Document Chat Engine
 */

import { AITokenUsage } from '../ai.types.js';

export type ChatProvider =
  | 'gemini'
  | 'openai'
  | 'claude'
  | 'azure'
  | 'openrouter'
  | 'local'
  | (string & {});

export type ChatSourceType =
  | 'text'
  | 'pdf'
  | 'ocr'
  | 'image'
  | 'translation'
  | 'summary'
  | 'audio'
  | 'video'
  | (string & {});

export type ChatMessageRole = 'user' | 'assistant' | 'system';

export interface ChatCitation {
  id: string;
  sourceIndex: number;
  sourceName: string;
  sourceType: ChatSourceType;
  chunkId: string;
  pageNumber?: number;
  snippet: string;
  relevanceScore: number;
}

export interface ChatContextChunk {
  id: string;
  sourceIndex: number;
  sourceName: string;
  sourceType: ChatSourceType;
  text: string;
  tokenCount: number;
  startChar: number;
  endChar: number;
  pageNumber?: number;
}

export interface ChatOptions {
  sessionId?: string;
  provider?: ChatProvider;
  model?: string;
  fallbackProviders?: ChatProvider[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  maxHistoryMessages?: number;
  maxContextChunks?: number;
  enableCitations?: boolean;
  enableStreaming?: boolean;
  enableVectorSearch?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
  exportTranscript?: boolean;
}

export interface ChatInputFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface ChatSourceInput {
  type: ChatSourceType;
  content?: string;
  file?: ChatInputFile;
  fileId?: string;
  name?: string;
  pageNumber?: number;
}

export interface ChatRequestPayload {
  sessionId?: string;
  question: string;
  sources?: ChatSourceInput[];
  options?: ChatOptions;
}

export interface ChatMessageRecord {
  messageId: string;
  sessionId: string;
  role: ChatMessageRole;
  content: string;
  citations?: ChatCitation[];
  tokenUsage?: AITokenUsage;
  durationMs?: number;
  createdAt: Date;
}

export interface ChatSessionRecord {
  sessionId: string;
  userId?: string | null;
  title: string;
  provider: ChatProvider;
  model: string;
  sourceType: ChatSourceType;
  totalMessages: number;
  tokenUsage: AITokenUsage;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}

export interface ChatUsageRecord {
  sessionId: string;
  provider: ChatProvider;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  status: 'completed' | 'failed';
  userId?: string | null;
  error?: string | null;
  createdAt?: Date;
}

export interface ChatHistoryRecord {
  userId?: string | null;
  toolName: string;
  sessionId: string;
  source: ChatSourceType;
  provider: ChatProvider;
  model: string;
  question: string;
  answerCharCount: number;
  processingTimeMs: number;
  tokenUsage: AITokenUsage;
  downloadUrl?: string | null;
  signedDownloadToken?: string | null;
  ipAddress?: string | null;
  device?: string | null;
  browser?: string | null;
  createdAt?: Date;
}

export interface ChatResult {
  sessionId: string;
  question: string;
  answer: string;
  referencedSources: ChatCitation[];
  provider: ChatProvider;
  model: string;
  tokenUsage: AITokenUsage;
  processingTime: number;
  metadata: Record<string, any>;
  downloadUrl?: string | null;
  signedDownloadToken?: string | null;
}

export interface ChatValidationResult {
  valid: boolean;
  error?: string;
  estimatedTokens?: number;
}

export interface IVectorSearchAdapter {
  indexChunks(sessionId: string, chunks: ChatContextChunk[]): Promise<void>;
  search(sessionId: string, query: string, topK?: number): Promise<ChatContextChunk[]>;
}
