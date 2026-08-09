/**
 * Standalone AI Module Constants
 * Central configuration constants, limits, default models, rate limits, and error messages.
 */

import { AIProvider, AIProviderCapabilities } from './ai.types.js';

export const SUPPORTED_AI_PROVIDERS: readonly AIProvider[] = [
  'gemini',
  'openai',
  'claude',
  'azure',
  'openrouter',
  'local',
] as const;

export const DEFAULT_AI_MODELS: Record<string, string> = {
  gemini: 'gemini-1.5-pro',
  openai: 'gpt-4o',
  claude: 'claude-3-5-sonnet-20240620',
  azure: 'gpt-4o',
  openrouter: 'openai/gpt-4o',
  local: 'llama3',
};

export const PROVIDER_CAPABILITIES: Record<string, AIProviderCapabilities> = {
  gemini: {
    supportsStreaming: true,
    supportsVision: true,
    supportsTools: true,
    supportsEmbeddings: true,
    maxContextTokens: 1000000,
  },
  openai: {
    supportsStreaming: true,
    supportsVision: true,
    supportsTools: true,
    supportsEmbeddings: true,
    maxContextTokens: 128000,
  },
  claude: {
    supportsStreaming: true,
    supportsVision: true,
    supportsTools: true,
    supportsEmbeddings: false,
    maxContextTokens: 200000,
  },
  azure: {
    supportsStreaming: true,
    supportsVision: true,
    supportsTools: true,
    supportsEmbeddings: true,
    maxContextTokens: 128000,
  },
  openrouter: {
    supportsStreaming: true,
    supportsVision: true,
    supportsTools: true,
    supportsEmbeddings: true,
    maxContextTokens: 128000,
  },
  local: {
    supportsStreaming: true,
    supportsVision: false,
    supportsTools: false,
    supportsEmbeddings: true,
    maxContextTokens: 32768,
  },
};

export const MAX_PROMPT_SIZE = {
  MAX_PROMPT_CHARS: 500000,
  MAX_PROMPT_TOKENS: 128000,
} as const;

export const MAX_CONTEXT_SIZE = {
  MAX_CONTEXT_TOKENS: 200000,
  MAX_MESSAGES: 500,
} as const;

export const AI_RETRY_LIMITS = {
  DEFAULT_MAX_RETRIES: 3,
  INITIAL_DELAY_MS: 1000,
  MAX_DELAY_MS: 10000,
  BACKOFF_FACTOR: 2,
} as const;

export const AI_TIMEOUTS = {
  DEFAULT_TIMEOUT_MS: 60000,
  EMBEDDING_TIMEOUT_MS: 30000,
  STREAM_TIMEOUT_MS: 120000,
} as const;

export const DEFAULT_RATE_LIMITS = {
  requestsPerMinute: 60,
  tokensPerMinute: 90000,
  maxConcurrentRequests: 5,
} as const;

export const AI_ERROR_MESSAGES = {
  PROVIDER_NOT_FOUND: 'Requested AI provider is not registered or supported.',
  UNCONFIGURED_PROVIDER: 'AI provider is missing required configuration or API keys.',
  EMPTY_PROMPT: 'Prompt content cannot be empty.',
  EXCEEDED_MAX_TOKENS: 'Prompt exceeds maximum allowable token limit.',
  INVALID_JSON_RESPONSE: 'Failed to parse structured JSON response from AI provider.',
  RATE_LIMIT_EXCEEDED: 'AI provider rate limit exceeded. Retry limit reached.',
  TIMEOUT: 'AI provider request timed out.',
  API_ERROR: 'AI provider execution encountered an error.',
  UNSUPPORTED_EMBEDDING: 'Embeddings are not supported by the selected provider or model.',
} as const;
