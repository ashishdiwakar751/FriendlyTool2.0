/**
 * Google Gemini AI Integration Module - Interfaces
 * Contracts for Repository, Service, and Controller (Phase 8.2).
 */

import { AIMessage, AIProviderCapabilities, AIStreamChunk } from '../ai.types.js';
import {
  GeminiContent,
  GeminiExecutionOptions,
  GeminiExecutionResult,
  GeminiProcessingHistoryRecord,
  GeminiPromptHistoryRecord,
  GeminiUsageLogRecord,
  GeminiValidationResult,
} from './gemini.types.js';

export interface IGeminiRepository {
  createUsageLog(data: Partial<GeminiUsageLogRecord>): Promise<GeminiUsageLogRecord>;
  createPromptHistory(data: Partial<GeminiPromptHistoryRecord>): Promise<GeminiPromptHistoryRecord>;
  createProcessingHistory(
    data: Partial<GeminiProcessingHistoryRecord>
  ): Promise<GeminiProcessingHistoryRecord>;
  getConversationHistory(conversationId: string): Promise<GeminiPromptHistoryRecord[]>;
}

export interface IGeminiService {
  validateRequest(options: GeminiExecutionOptions): Promise<GeminiValidationResult>;
  execute(options: GeminiExecutionOptions): Promise<GeminiExecutionResult>;
  stream(
    options: GeminiExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk>;
  getCapabilities(): AIProviderCapabilities;
  estimateTokens(prompt: string | AIMessage[] | GeminiContent[]): number;
}
