import type { ReactNode } from 'react';
import type {
  AiProviderId,
  AiProvider,
  AiModel,
  AiToolId,
  AiCategoryType,
  AiCategory,
  AiTool,
  AiChatMessage,
  AiConversation,
  PromptTemplate,
  RecentAiJob,
  AiProcessingOptions,
  AiProcessResult,
} from './ai.types.js';

export interface IAiService {
  getProviders(): Promise<AiProvider[]>;
  getModelsByProvider(providerId: AiProviderId): Promise<AiModel[]>;
  getTools(): Promise<AiTool[]>;
  getToolsByCategory(category: AiCategoryType): Promise<AiTool[]>;
  getFavoriteTools(): Promise<AiTool[]>;
  toggleFavoriteTool(toolId: string): Promise<string[]>;
  getConversations(): Promise<AiConversation[]>;
  getConversationById(id: string): Promise<AiConversation | null>;
  createConversation(
    toolId: AiToolId,
    providerId: AiProviderId,
    modelId: string,
    systemPrompt?: string
  ): Promise<AiConversation>;
  deleteConversation(id: string): Promise<boolean>;
  sendMessageStream(
    conversationId: string,
    content: string,
    attachments?: File[],
    options?: AiProcessingOptions,
    onChunk?: (chunk: string) => void
  ): Promise<AiChatMessage>;
  processSingleTask(
    toolId: AiToolId,
    content: string,
    files?: File[],
    options?: AiProcessingOptions
  ): Promise<AiProcessResult>;
  getRecentJobs(limit?: number): Promise<RecentAiJob[]>;
  getPromptTemplates(): Promise<PromptTemplate[]>;
  exportMarkdown(content: string, filename: string): void;
  downloadResponse(content: string, filename: string, format: 'md' | 'txt' | 'json'): void;
  getCategories(): AiCategory[];
}

export interface AiLayoutProps {
  children: ReactNode;
  activeCategory?: AiCategoryType;
  onSelectCategory?: (category: AiCategoryType) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  activeProviderId?: AiProviderId;
  onProviderChange?: (providerId: AiProviderId) => void;
  activeModelId?: string;
  onModelChange?: (modelId: string) => void;
}

export interface AiHomePageProps {
  onSelectTool?: (toolId: AiToolId) => void;
}

export interface AiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeCategory: AiCategoryType;
  onSelectCategory: (category: AiCategoryType) => void;
  categories: AiCategory[];
  favoritesCount?: number;
  historyCount?: number;
  activeProviderId: AiProviderId;
  onProviderChange: (providerId: AiProviderId) => void;
  onOpenHistory?: () => void;
  onOpenTemplates?: () => void;
}

export interface AiToolbarProps {
  activeCategory: AiCategoryType;
  onCategoryChange: (category: AiCategoryType) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeProviderId: AiProviderId;
  onProviderChange: (providerId: AiProviderId) => void;
  activeModelId: string;
  onModelChange: (modelId: string) => void;
  providers: AiProvider[];
  models: AiModel[];
  onNewChat?: () => void;
  totalToolsCount: number;
}

export interface UploadAreaProps {
  onFilesSelected: (files: File[]) => void;
  acceptedFormats?: string[];
  maxFiles?: number;
  multiple?: boolean;
  isUploading?: boolean;
  disabled?: boolean;
  title?: string;
  subtitle?: string;
}

export interface ConversationPanelProps {
  conversation: AiConversation | null;
  messages: AiChatMessage[];
  isGenerating: boolean;
  onSendMessage: (content: string, attachments?: File[]) => void;
  onStopGeneration?: () => void;
  onRetryRequest?: (messageId: string) => void;
  onCopyResponse?: (content: string) => void;
  providerId: AiProviderId;
  modelId: string;
  systemPrompt?: string;
  onSystemPromptChange?: (prompt: string) => void;
  acceptedFormats?: string[];
}

export interface ResultPanelProps {
  result: AiProcessResult | null;
  isLoading?: boolean;
  onCopy: (content: string) => void;
  onExport: (content: string, format: 'md' | 'txt' | 'json') => void;
  onReset: () => void;
  title?: string;
}

export interface ProviderSelectorProps {
  providers: AiProvider[];
  selectedProviderId: AiProviderId;
  onSelectProvider: (providerId: AiProviderId) => void;
  compact?: boolean;
}

export interface ModelSelectorProps {
  models: AiModel[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  compact?: boolean;
}

export interface PromptEditorProps {
  prompt: string;
  onChange: (value: string) => void;
  systemPrompt?: string;
  onSystemPromptChange?: (value: string) => void;
  templates?: PromptTemplate[];
  onSelectTemplate?: (template: PromptTemplate) => void;
  disabled?: boolean;
  placeholder?: string;
  title?: string;
}

export interface ChatHistoryProps {
  conversations: AiConversation[];
  activeConversationId?: string;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onNewChat: () => void;
  isLoading?: boolean;
}

export interface RecentAiJobsProps {
  jobs: RecentAiJob[];
  onViewJob?: (job: RecentAiJob) => void;
  isLoading?: boolean;
}

export interface FavoriteAiToolsProps {
  tools: AiTool[];
  onSelectTool: (tool: AiTool) => void;
  onToggleFavorite: (toolId: string) => void;
  isLoading?: boolean;
}
