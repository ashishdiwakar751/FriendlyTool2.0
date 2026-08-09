/**
 * Google Gemini AI Integration Module - Types & Interfaces
 * Provider-specific types for Google Gemini API integration (Phase 8.2).
 */

import {
  AIMessage,
  AIMessageRole,
  AIProviderCapabilities,
  AITokenUsage,
  AIToolCall,
} from '../ai.types.js';

export type GeminiModel =
  | 'gemini-2.5-flash'
  | 'gemini-2.5-pro'
  | 'gemini-1.5-flash'
  | 'gemini-1.5-pro'
  | 'gemini-1.0-pro'
  | (string & {});

export type GeminiRole = 'user' | 'model' | 'system' | 'function';

export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parameters?: Record<string, unknown>;
}

export interface GeminiTool {
  functionDeclarations?: GeminiFunctionDeclaration[];
}

export interface GeminiInlineData {
  mimeType: string;
  data: string; // Base64 string
}

export interface GeminiPart {
  text?: string;
  inlineData?: GeminiInlineData;
  functionCall?: {
    name: string;
    args: Record<string, unknown>;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
  };
}

export interface GeminiContent {
  role: GeminiRole;
  parts: GeminiPart[];
}

export interface GeminiInputFile {
  buffer: Buffer;
  mimetype: string;
  originalname?: string;
  size?: number;
}

export interface GeminiExecutionOptions {
  provider?: 'gemini';
  model?: GeminiModel;
  apiKey?: string;
  prompt?: string | AIMessage[] | GeminiContent[];
  systemInstruction?: string;
  temperature?: number;
  topP?: number;
  topK?: number;
  maxOutputTokens?: number;
  stream?: boolean;
  responseFormat?: 'text' | 'json';
  tools?: GeminiTool[];
  conversationId?: string;
  timeoutMs?: number;
  maxRetries?: number;
  files?: GeminiInputFile[];
  metadata?: Record<string, unknown>;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface GeminiExecutionResult {
  provider: 'gemini';
  model: string;
  text: string;
  json?: Record<string, unknown> | Array<unknown>;
  finishReason?: string;
  usage: AITokenUsage;
  tokenCount: number;
  durationMs: number;
  conversationId?: string;
  toolCalls?: AIToolCall[];
  raw?: unknown;
}

export interface GeminiValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface GeminiUsageLogRecord {
  id?: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  status: 'completed' | 'failed';
  userId?: string;
  conversationId?: string;
  error?: string;
  createdAt?: Date;
}

export interface GeminiPromptHistoryRecord {
  id?: string;
  conversationId: string;
  role: AIMessageRole | GeminiRole;
  content: string;
  toolCalls?: AIToolCall[];
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface GeminiProcessingHistoryRecord {
  id?: string;
  userId?: string;
  toolName: string;
  status: 'completed' | 'failed' | 'processing';
  processingTimeMs: number;
  conversationId?: string;
  inputSummary?: string;
  outputSummary?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  createdAt?: Date;
}
