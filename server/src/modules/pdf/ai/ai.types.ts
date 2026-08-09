/**
 * AI Foundation Types
 * Provider-independent representations for AI operations across models and providers.
 */

export type AIProvider =
  | 'openai'
  | 'gemini'
  | 'claude'
  | 'azure'
  | 'openrouter'
  | 'local'
  | (string & {});

export type AIStatus = 'idle' | 'processing' | 'streaming' | 'completed' | 'failed';

export type AITaskType =
  | 'summarize'
  | 'translate'
  | 'chat'
  | 'explain'
  | 'notes'
  | 'quiz'
  | 'prompt'
  | 'embedding'
  | 'custom';

export type AIMessageRole = 'system' | 'user' | 'assistant' | 'function' | 'tool';

export interface AIToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface AIMessage {
  role: AIMessageRole;
  content: string;
  name?: string;
  toolCalls?: AIToolCall[];
  toolCallId?: string;
}

export interface AIConversation {
  id: string;
  messages: AIMessage[];
  systemPrompt?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface AIEmbedding {
  vector: number[];
  dimensions: number;
  model: string;
}

export interface AITokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AIExecutionOptions {
  provider?: AIProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stream?: boolean;
  responseFormat?: 'text' | 'json';
  tools?: Record<string, unknown>[];
  stopSequences?: string[];
  timeoutMs?: number;
  retryCount?: number;
  systemPrompt?: string;
  metadata?: Record<string, unknown>;
}

export interface AIExecutionResult {
  text: string;
  json?: Record<string, unknown> | Array<unknown>;
  finishReason?: string;
  usage?: AITokenUsage;
  provider: AIProvider;
  model: string;
  durationMs: number;
  raw?: unknown;
}

export interface AIStreamChunk {
  text: string;
  delta: string;
  index: number;
  isFinal: boolean;
  finishReason?: string;
}

export interface AIError {
  code: string;
  message: string;
  provider?: AIProvider;
  status?: number;
  details?: unknown;
}
