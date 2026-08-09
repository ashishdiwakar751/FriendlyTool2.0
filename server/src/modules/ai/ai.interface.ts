/**
 * Standalone AI Module Interfaces
 * Contracts for Providers, Validators, Prompt Builders, and AI Services.
 */

import {
  AIEmbedding,
  AIExecutionOptions,
  AIExecutionResult,
  AIMessage,
  AIProvider,
  AIProviderCapabilities,
  AIStreamChunk,
} from './ai.types.js';

export interface IAIProvider {
  readonly name: AIProvider;
  isConfigured(): boolean;
  getCapabilities?(): AIProviderCapabilities;
  execute(prompt: string | AIMessage[], options?: AIExecutionOptions): Promise<AIExecutionResult>;
  stream(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk>;
  embed(text: string | string[], options?: AIExecutionOptions): Promise<AIEmbedding[]>;
  estimateTokens(text: string | AIMessage[]): number;
}

export interface IAIValidator {
  validatePrompt(prompt: string | AIMessage[]): { isValid: boolean; errors: string[] };
  validateProvider(provider: string): { isValid: boolean; errors: string[] };
  validateModel(provider: string, model: string): { isValid: boolean; errors: string[] };
  validateContext(messages: AIMessage[], maxTokens?: number): { isValid: boolean; errors: string[] };
  validateResponse(
    result: AIExecutionResult,
    expectedFormat?: 'text' | 'json'
  ): { isValid: boolean; errors: string[] };
}

export interface IAIPromptBuilder {
  buildPrompt(systemPrompt?: string, userPrompt?: string, context?: string): AIMessage[];
  formatConversation(messages: AIMessage[]): string;
}

export interface IAIService {
  preparePrompt(
    prompt: string | AIMessage[],
    systemPrompt?: string,
    options?: AIExecutionOptions
  ): AIMessage[];
  validate(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions
  ): Promise<{ isValid: boolean; errors: string[] }>;
  execute(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions
  ): Promise<AIExecutionResult>;
  stream(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk>;
  estimateTokens(text: string | AIMessage[]): number;
  cleanup(): Promise<void>;
}
