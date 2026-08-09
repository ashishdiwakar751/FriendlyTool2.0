export type AiProviderId = 'gemini' | 'openai' | 'anthropic' | 'ollama';

export interface AiModel {
  id: string;
  name: string;
  providerId: AiProviderId;
  maxTokens: number;
  contextWindow: number;
  description: string;
  badge?: string;
  isDefault?: boolean;
}

export interface AiProvider {
  id: AiProviderId;
  name: string;
  description: string;
  iconName: string;
  badge: string;
  isAvailable: boolean;
  defaultModel: string;
  models: AiModel[];
}

export type AiToolId =
  | 'gemini-chat'
  | 'ocr-pipeline'
  | 'translation'
  | 'summarization'
  | 'document-chat'
  | 'ai-assistant';

export type AiCategoryType =
  | 'all'
  | 'chat'
  | 'ocr'
  | 'translation'
  | 'summarization'
  | 'doc-chat'
  | 'assistant';

export interface AiCategory {
  id: AiCategoryType;
  name: string;
  description: string;
  iconName: string;
  count: number;
}

export interface AiTool {
  id: AiToolId;
  name: string;
  category: AiCategoryType;
  description: string;
  iconName: string;
  route: string;
  badge?: string;
  isFavorite?: boolean;
  acceptedFormats?: string[];
  usageCount: number;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  tokensUsed?: number;
  processingTimeMs?: number;
  providerId?: AiProviderId;
  modelId?: string;
  attachments?: string[];
  error?: string;
}

export interface AiConversation {
  id: string;
  title: string;
  toolId: AiToolId;
  providerId: AiProviderId;
  modelId: string;
  messages: AiChatMessage[];
  createdAt: string;
  updatedAt: string;
  systemPrompt?: string;
  isFavorite?: boolean;
  metadata?: Record<string, unknown>;
}

export interface PromptTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  promptText: string;
  systemPrompt?: string;
  tags: string[];
}

export interface RecentAiJob {
  id: string;
  toolId: AiToolId;
  toolName: string;
  providerId: AiProviderId;
  modelId: string;
  fileName?: string;
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  tokensUsed: number;
  processingTimeMs: number;
  previewText?: string;
}

export interface AiProcessingOptions {
  providerId?: AiProviderId;
  modelId?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  targetLanguage?: string;
  summaryLength?: 'short' | 'medium' | 'detailed';
  ocrMode?: 'text' | 'tables' | 'handwriting';
}

export interface AiProcessResult {
  success: boolean;
  resultId: string;
  content: string;
  rawData?: unknown;
  formattedMarkdown?: string;
  tokensUsed: number;
  processingTimeMs: number;
  providerId: AiProviderId;
  modelId: string;
  downloadUrl?: string;
  fileName?: string;
}
