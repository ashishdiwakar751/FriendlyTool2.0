/**
 * Global AI Assistant - Types & Interfaces
 * Orchestration layer types for the FriendlyTool platform AI Assistant.
 * Phase 8.7 — AI Assistant
 */

import { AITokenUsage } from '../ai.types.js';

export type AssistantProvider =
  | 'gemini'
  | 'openai'
  | 'claude'
  | 'azure'
  | 'openrouter'
  | 'local'
  | (string & {});

export type AssistantSourceType =
  | 'pdf'
  | 'image'
  | 'ocr'
  | 'translation'
  | 'summary'
  | 'chat_history'
  | 'text'
  | 'video'
  | 'audio'
  | (string & {});

export type AssistantMessageRole = 'user' | 'assistant' | 'system';

export type AssistantIntent =
  | 'general_conversation'
  | 'document_understanding'
  | 'pdf_assistance'
  | 'image_assistance'
  | 'ocr_assistance'
  | 'translation_assistance'
  | 'summarization_assistance'
  | 'tool_recommendation'
  | 'workflow_guidance'
  | 'agent_delegation';

export type AssistantCapability =
  | 'general_conversation'
  | 'document_understanding'
  | 'pdf_assistance'
  | 'image_assistance'
  | 'ocr_assistance'
  | 'translation_assistance'
  | 'summarization_assistance'
  | 'tool_recommendation'
  | 'workflow_guidance'
  | 'conversation_memory'
  | 'streaming'
  | 'future_agent_support';

export interface ReferencedService {
  serviceName: string;
  action: string;
  status: 'success' | 'failed' | 'bypassed';
  durationMs: number;
  details?: Record<string, any>;
}

export interface AssistantCitation {
  id: string;
  sourceIndex: number;
  sourceName: string;
  sourceType: AssistantSourceType;
  snippet: string;
  relevanceScore: number;
  pageNumber?: number;
}

export interface AssistantInputFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface AssistantSourceInput {
  type: AssistantSourceType;
  content?: string;
  file?: AssistantInputFile;
  fileId?: string;
  name?: string;
  pageNumber?: number;
  metadata?: Record<string, any>;
}

export interface AssistantOptions {
  sessionId?: string;
  provider?: AssistantProvider;
  model?: string;
  fallbackProviders?: AssistantProvider[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  maxHistoryMessages?: number;
  enableCitations?: boolean;
  enableStreaming?: boolean;
  enableAgentMode?: boolean;
  targetLanguage?: string;
  summaryFormat?: string;
  timeoutMs?: number;
  maxRetries?: number;
  exportFormat?: 'json' | 'markdown' | 'txt';
}

export interface AssistantRequestPayload {
  sessionId?: string;
  prompt: string;
  sources?: AssistantSourceInput[];
  options?: AssistantOptions;
}

export interface AssistantAgentTask {
  taskId: string;
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  result?: any;
}

export interface AssistantAgentContext {
  agentId: string;
  agentName: string;
  planSteps: string[];
  tasks: AssistantAgentTask[];
  executionStatus: 'idle' | 'running' | 'completed' | 'failed';
}

export interface AssistantValidationResult {
  isValid: boolean;
  error?: string;
  sanitizedProvider: AssistantProvider;
  sanitizedModel: string;
}

export interface AssistantResult {
  sessionId: string;
  prompt: string;
  response: string;
  detectedIntent: AssistantIntent;
  referencedServices: ReferencedService[];
  citations: AssistantCitation[];
  provider: AssistantProvider;
  model: string;
  tokenUsage: AITokenUsage;
  processingTime: number;
  metadata: Record<string, any>;
  downloadUrl?: string;
  signedDownloadToken?: string;
}

export interface AssistantSessionRecord {
  sessionId: string;
  userId?: string | null;
  title: string;
  provider: AssistantProvider;
  model: string;
  totalMessages: number;
  tokenUsage: AITokenUsage;
  metadata: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AssistantMessageRecord {
  messageId: string;
  sessionId: string;
  role: AssistantMessageRole;
  content: string;
  intent?: AssistantIntent;
  referencedServices?: ReferencedService[];
  citations?: AssistantCitation[];
  tokenUsage?: AITokenUsage;
  durationMs?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AssistantUsageRecord {
  sessionId: string;
  provider: AssistantProvider;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  status: 'completed' | 'failed';
  userId?: string | null;
  error?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AssistantHistoryRecord {
  userId?: string | null;
  toolName: string;
  sessionId: string;
  intent: AssistantIntent;
  provider: AssistantProvider;
  model: string;
  prompt: string;
  responseCharCount: number;
  processingTimeMs: number;
  tokenUsage: AITokenUsage;
  downloadUrl?: string | null;
  signedDownloadToken?: string | null;
  ipAddress?: string | null;
  device?: string | null;
  browser?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}
