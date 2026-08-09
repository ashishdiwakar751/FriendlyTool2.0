import { appFoundationService, AppFoundationService } from '../../services/app.service.js';
import { getApiBaseUrl } from '../../utils/oauth.js';
import type { IAiService } from './ai.interface.js';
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

const FAVORITES_STORAGE_KEY = 'friendly_ai_favorites';
const CONVERSATIONS_STORAGE_KEY = 'friendly_ai_conversations';
const RECENT_JOBS_STORAGE_KEY = 'friendly_ai_recent_jobs';

export class AiService implements IAiService {
  private static instance: AiService;
  private foundation: AppFoundationService;

  private categories: AiCategory[] = [
    { id: 'all', name: 'All AI Tools', description: 'Explore full suite of AI models & document tools', iconName: 'Sparkles', count: 6 },
    { id: 'chat', name: 'Gemini Chat', description: 'Multi-turn intelligent dialog powered by Gemini 2.5 Flash & Pro', iconName: 'MessageSquare', count: 1 },
    { id: 'ocr', name: 'OCR Pipeline', description: 'Extract text, tables, and structures from scanned files', iconName: 'ScanText', count: 1 },
    { id: 'translation', name: 'Translation', description: 'Translate multi-lingual documents preserving formatting', iconName: 'Languages', count: 1 },
    { id: 'summarization', name: 'Summarization', description: 'Generate executive summaries and key bullet points', iconName: 'FileText', count: 1 },
    { id: 'doc-chat', name: 'Document Chat', description: 'Interactive Q&A directly grounded in uploaded documents', iconName: 'FileCode', count: 1 },
    { id: 'assistant', name: 'AI Assistant', description: 'Smart assistant for code review, editing, and prompt engineering', iconName: 'Bot', count: 1 },
  ];

  private providers: AiProvider[] = [
    {
      id: 'gemini',
      name: 'Google Gemini',
      description: 'Ultra-fast multimodal reasoning and high-throughput execution',
      iconName: 'Sparkles',
      badge: 'Recommended',
      isAvailable: true,
      defaultModel: 'gemini-2.5-flash',
      models: [
        {
          id: 'gemini-2.5-flash',
          name: 'Gemini 2.5 Flash',
          providerId: 'gemini',
          maxTokens: 8192,
          contextWindow: 1048576,
          description: 'Lightning-fast response for general chat and document analysis',
          badge: 'Fastest',
          isDefault: true,
        },
        {
          id: 'gemini-2.5-pro',
          name: 'Gemini 2.5 Pro',
          providerId: 'gemini',
          maxTokens: 8192,
          contextWindow: 2097152,
          description: 'Advanced reasoning and complex document understanding',
          badge: 'High Precision',
        },
        {
          id: 'gemini-1.5-flash',
          name: 'Gemini 1.5 Flash',
          providerId: 'gemini',
          maxTokens: 8192,
          contextWindow: 1048576,
          description: 'Balanced speed and accuracy for daily tasks',
        },
      ],
    },
    {
      id: 'openai',
      name: 'OpenAI GPT',
      description: 'Industry standard for code generation and instruction following',
      iconName: 'Cpu',
      badge: 'Popular',
      isAvailable: true,
      defaultModel: 'gpt-4o',
      models: [
        {
          id: 'gpt-4o',
          name: 'GPT-4o',
          providerId: 'openai',
          maxTokens: 4096,
          contextWindow: 128000,
          description: 'Flagship high-intelligence model for complex tasks',
          badge: 'Top Tier',
          isDefault: true,
        },
        {
          id: 'gpt-4o-mini',
          name: 'GPT-4o Mini',
          providerId: 'openai',
          maxTokens: 4096,
          contextWindow: 128000,
          description: 'Cost-effective model for routine tasks',
          badge: 'Lightweight',
        },
        {
          id: 'o3-mini',
          name: 'o3-mini',
          providerId: 'openai',
          maxTokens: 4096,
          contextWindow: 200000,
          description: 'Specialized reasoning model for science, math & code',
          badge: 'Reasoning',
        },
      ],
    },
    {
      id: 'anthropic',
      name: 'Anthropic Claude',
      description: 'Nuanced writing, precise document extraction, and safety focus',
      iconName: 'Brain',
      badge: 'Creative',
      isAvailable: true,
      defaultModel: 'claude-3-5-sonnet',
      models: [
        {
          id: 'claude-3-5-sonnet',
          name: 'Claude 3.5 Sonnet',
          providerId: 'anthropic',
          maxTokens: 8192,
          contextWindow: 200000,
          description: 'State-of-the-art capability in code and writing',
          badge: 'Pro Choice',
          isDefault: true,
        },
        {
          id: 'claude-3-5-haiku',
          name: 'Claude 3.5 Haiku',
          providerId: 'anthropic',
          maxTokens: 4096,
          contextWindow: 200000,
          description: 'Super-fast response time for rapid iteration',
          badge: 'Speed',
        },
      ],
    },
    {
      id: 'ollama',
      name: 'Local Ollama',
      description: 'Private, self-hosted open-source model pipeline',
      iconName: 'Server',
      badge: 'Private',
      isAvailable: true,
      defaultModel: 'deepseek-r1',
      models: [
        {
          id: 'deepseek-r1',
          name: 'DeepSeek R1',
          providerId: 'ollama',
          maxTokens: 8192,
          contextWindow: 64000,
          description: 'Open reasoning model for private offline environments',
          badge: 'Open Weight',
          isDefault: true,
        },
        {
          id: 'llama3.3-70b',
          name: 'Llama 3.3 70B',
          providerId: 'ollama',
          maxTokens: 4096,
          contextWindow: 128000,
          description: 'Powerful general purpose open model',
        },
      ],
    },
  ];

  private tools: AiTool[] = [
    {
      id: 'gemini-chat',
      name: 'Gemini Chat',
      category: 'chat',
      description: 'Interactive multi-turn conversation with Google Gemini AI',
      iconName: 'Sparkles',
      route: '/ai/gemini-chat',
      badge: 'Popular',
      usageCount: 5420,
    },
    {
      id: 'ocr-pipeline',
      name: 'OCR Pipeline',
      category: 'ocr',
      description: 'Extract clean text & structured tabular data from images and PDFs',
      iconName: 'ScanText',
      route: '/ai/ocr-pipeline',
      badge: 'AI Vision',
      acceptedFormats: ['.pdf', '.png', '.jpg', '.jpeg', '.webp'],
      usageCount: 3890,
    },
    {
      id: 'translation',
      name: 'AI Translation',
      category: 'translation',
      description: 'Translate documents across 50+ languages maintaining formatting',
      iconName: 'Languages',
      route: '/ai/translation',
      acceptedFormats: ['.pdf', '.txt', '.docx'],
      usageCount: 2950,
    },
    {
      id: 'summarization',
      name: 'AI Summarization',
      category: 'summarization',
      description: 'Condense long papers, PDFs, and legal text into key summaries',
      iconName: 'FileText',
      route: '/ai/summarization',
      badge: 'Pro',
      acceptedFormats: ['.pdf', '.txt', '.docx'],
      usageCount: 4120,
    },
    {
      id: 'document-chat',
      name: 'Document Chat',
      category: 'doc-chat',
      description: 'Ask questions directly against multi-page PDFs with instant citation',
      iconName: 'FileCode',
      route: '/ai/document-chat',
      badge: 'RAG Powered',
      acceptedFormats: ['.pdf', '.txt'],
      usageCount: 6100,
    },
    {
      id: 'ai-assistant',
      name: 'AI Assistant',
      category: 'assistant',
      description: 'Coding, prompt optimization, formatting, and task automation helper',
      iconName: 'Bot',
      route: '/ai/ai-assistant',
      usageCount: 1840,
    },
  ];

  private promptTemplates: PromptTemplate[] = [
    {
      id: 'exec-summary',
      name: 'Executive Summary',
      category: 'Summarization',
      description: 'Generates structured bullet-point executive summaries for decision makers',
      systemPrompt: 'You are an executive assistant. Provide structured, bulleted summaries with key takeaways and actionable insights.',
      promptText: 'Please summarize the attached document or text into key findings, strategic implications, and next steps.',
      tags: ['Executive', 'Summary', 'Business'],
    },
    {
      id: 'code-reviewer',
      name: 'Senior Code Reviewer',
      category: 'Assistant',
      description: 'Analyzes code snippet for performance, security, and edge cases',
      systemPrompt: 'You are a Principal Software Architect. Review code for bugs, security vulnerabilities, memory leaks, and performance bottlenecks.',
      promptText: 'Analyze this code snippet. List potential bugs, optimization suggestions, and clean code refactorings.',
      tags: ['Code', 'Engineering', 'Architecture'],
    },
    {
      id: 'ocr-formatter',
      name: 'OCR Data Cleaner',
      category: 'OCR',
      description: 'Clean raw extracted OCR text and reformat into Markdown tables',
      systemPrompt: 'You are an OCR layout restoration AI. Fix broken words, fix punctuation, and format numerical tables into clean Markdown tables.',
      promptText: 'Clean up the following raw OCR text, preserve structured headers, and output clean Markdown.',
      tags: ['OCR', 'Tables', 'Markdown'],
    },
    {
      id: 'tech-translator',
      name: 'Technical Translator',
      category: 'Translation',
      description: 'Accurate technical translation preserving domain jargon and symbols',
      systemPrompt: 'You are a professional technical translator. Maintain exact engineering terminology and structural markup.',
      promptText: 'Translate the following document to [Language] ensuring technical terms remain accurate.',
      tags: ['Translation', 'Localization', 'Docs'],
    },
  ];

  constructor(foundation: AppFoundationService = appFoundationService) {
    this.foundation = foundation;
  }

  public static getInstance(): AiService {
    if (!AiService.instance) {
      AiService.instance = new AiService();
    }
    return AiService.instance;
  }

  public getCategories(): AiCategory[] {
    return [...this.categories];
  }

  public async getProviders(): Promise<AiProvider[]> {
    return [...this.providers];
  }

  public async getModelsByProvider(providerId: AiProviderId): Promise<AiModel[]> {
    const provider = this.providers.find((p) => p.id === providerId);
    return provider ? provider.models : [];
  }

  public async getTools(): Promise<AiTool[]> {
    const favorites = this.getFavoriteIdsFromStorage();
    return this.tools.map((t) => ({
      ...t,
      isFavorite: favorites.includes(t.id),
    }));
  }

  public async getToolsByCategory(category: AiCategoryType): Promise<AiTool[]> {
    const tools = await this.getTools();
    if (category === 'all') return tools;
    return tools.filter((t) => t.category === category);
  }

  public async getFavoriteTools(): Promise<AiTool[]> {
    const tools = await this.getTools();
    return tools.filter((t) => t.isFavorite);
  }

  public async toggleFavoriteTool(toolId: string): Promise<string[]> {
    let favorites = this.getFavoriteIdsFromStorage();
    if (favorites.includes(toolId)) {
      favorites = favorites.filter((id) => id !== toolId);
    } else {
      favorites.push(toolId);
    }
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
    return favorites;
  }

  public async getConversations(): Promise<AiConversation[]> {
    try {
      const stored = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Ignore parse error
    }
    return [];
  }

  public async getConversationById(id: string): Promise<AiConversation | null> {
    const conversations = await this.getConversations();
    return conversations.find((c) => c.id === id) || null;
  }

  public async createConversation(
    toolId: AiToolId,
    providerId: AiProviderId = 'gemini',
    modelId: string = 'gemini-2.5-flash',
    systemPrompt?: string
  ): Promise<AiConversation> {
    const newConv: AiConversation = {
      id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: `New ${this.getToolName(toolId)}`,
      toolId,
      providerId,
      modelId,
      messages: systemPrompt
        ? [
            {
              id: `msg_sys_${Date.now()}`,
              role: 'system',
              content: systemPrompt,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]
        : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      systemPrompt,
    };

    const conversations = await this.getConversations();
    conversations.unshift(newConv);
    this.saveConversations(conversations);
    return newConv;
  }

  public async deleteConversation(id: string): Promise<boolean> {
    const conversations = await this.getConversations();
    const filtered = conversations.filter((c) => c.id !== id);
    this.saveConversations(filtered);
    return true;
  }

  public async sendMessageStream(
    conversationId: string,
    content: string,
    attachments?: File[],
    options?: AiProcessingOptions,
    onChunk?: (chunk: string) => void
  ): Promise<AiChatMessage> {
    const startTime = Date.now();
    const conversations = await this.getConversations();
    let conv = conversations.find((c) => c.id === conversationId);

    if (!conv) {
      conv = await this.createConversation(
        'gemini-chat',
        options?.providerId || 'gemini',
        options?.modelId || 'gemini-2.5-flash',
        options?.systemPrompt
      );
    }

    const userMessage: AiChatMessage = {
      id: `msg_user_${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachments: attachments ? attachments.map((f) => f.name) : undefined,
    };

    conv.messages.push(userMessage);

    // Update conversation title if first user message
    if (conv.messages.filter((m) => m.role === 'user').length === 1) {
      conv.title = content.slice(0, 30) + (content.length > 30 ? '...' : '');
    }

    // Attempt real API call
    const baseUrl = getApiBaseUrl();
    const formData = new FormData();
    formData.append('question', content);
    formData.append('provider', options?.providerId || conv.providerId || 'gemini');
    if (options?.modelId) formData.append('model', options.modelId);
    if (options?.systemPrompt) formData.append('systemPrompt', options.systemPrompt);
    if (attachments && attachments.length > 0) {
      formData.append('file', attachments[0]);
    }

    const res = await fetch(`${baseUrl}/ai/chat`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `AI request failed with status ${res.status}`);
    }

    const json = await res.json();
    const data = json?.data || json;
    const responseText = data.answer || data.content || '';

    const chunks = responseText.match(/.{1,12}/g) || [responseText];

    let fullText = '';
    for (const chunk of chunks) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      fullText += chunk;
      if (onChunk) {
        onChunk(chunk);
      }
    }

    const processingTimeMs = Date.now() - startTime;
    const tokensUsed = Math.floor(content.length / 4 + fullText.length / 4 + 40);

    const assistantMessage: AiChatMessage = {
      id: `msg_ast_${Date.now()}`,
      role: 'assistant',
      content: fullText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      tokensUsed,
      processingTimeMs,
      providerId: options?.providerId || conv.providerId,
      modelId: options?.modelId || conv.modelId,
    };

    conv.messages.push(assistantMessage);
    conv.updatedAt = new Date().toISOString();
    this.saveConversations(conversations);

    // Log job to recent jobs
    this.addRecentJob({
      id: `job_${Date.now()}`,
      toolId: conv.toolId,
      toolName: this.getToolName(conv.toolId),
      providerId: options?.providerId || conv.providerId,
      modelId: options?.modelId || conv.modelId,
      fileName: attachments?.[0]?.name,
      status: 'completed',
      createdAt: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString(),
      tokensUsed,
      processingTimeMs,
      previewText: fullText.slice(0, 80) + '...',
    });

    return assistantMessage;
  }

  public async processSingleTask(
    toolId: AiToolId,
    content: string,
    files?: File[],
    options?: AiProcessingOptions
  ): Promise<AiProcessResult> {
    const startTime = Date.now();
    const providerId = options?.providerId || 'gemini';
    const modelId = options?.modelId || 'gemini-2.5-flash';
    const fileName = files?.[0]?.name || 'document.pdf';

    const baseUrl = getApiBaseUrl();
    const formData = new FormData();
    formData.append('provider', providerId);
    if (modelId) formData.append('model', modelId);
    if (content) {
      formData.append('prompt', content);
      formData.append('question', content);
      formData.append('content', content);
    }
    if (options?.systemPrompt) formData.append('systemPrompt', options.systemPrompt);
    if (options?.targetLanguage) formData.append('targetLanguage', options.targetLanguage);
    if (options?.summaryLength) formData.append('summaryType', options.summaryLength);

    if (files && files.length > 0) {
      formData.append('file', files[0]);
    }

    let endpoint = `${baseUrl}/ai/chat`;
    if (toolId === 'summarization' || (toolId as string) === 'ai-summarize') {
      endpoint = `${baseUrl}/ai/summarize`;
    } else if (toolId === 'translation' || (toolId as string) === 'ai-translate') {
      endpoint = `${baseUrl}/ai/translate`;
    } else if (toolId === 'ai-assistant' || (toolId as string) === 'ai-explain') {
      endpoint = `${baseUrl}/ai/explain`;
    } else if ((toolId as string) === 'ai-notes') {
      endpoint = `${baseUrl}/ai/notes`;
    } else if ((toolId as string) === 'ai-quiz') {
      endpoint = `${baseUrl}/ai/quiz`;
    } else if (toolId === 'ocr-pipeline' || (toolId as string) === 'pdf-ocr' || (toolId as string) === 'image-ocr') {
      endpoint = files && files[0]?.type?.includes('image') ? `${baseUrl}/ocr/image-ocr` : `${baseUrl}/ocr/pdf-ocr`;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `AI processing failed with status ${res.status}`);
    }

    const json = await res.json();
    const data = json?.data || json;
    const outputContent =
      data.answer ||
      data.summary ||
      data.translatedText ||
      data.explanation ||
      data.notes ||
      data.extractedText ||
      data.text ||
      (typeof data === 'string' ? data : JSON.stringify(data, null, 2));

    const processingTimeMs = Date.now() - startTime;
    const tokensUsed = data.tokenUsage?.totalTokens || Math.floor(outputContent.length / 4 + 120);

    const result: AiProcessResult = {
      success: true,
      resultId: `res_${Date.now()}`,
      content: outputContent,
      formattedMarkdown: outputContent,
      tokensUsed,
      processingTimeMs,
      providerId,
      modelId,
      fileName,
    };

    this.addRecentJob({
      id: `job_${Date.now()}`,
      toolId,
      toolName: this.getToolName(toolId),
      providerId,
      modelId,
      fileName,
      status: 'completed',
      createdAt: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString(),
      tokensUsed,
      processingTimeMs,
      previewText: outputContent.slice(0, 80) + '...',
    });

    return result;
  }

  public async getRecentJobs(limit: number = 10): Promise<RecentAiJob[]> {
    try {
      const stored = localStorage.getItem(RECENT_JOBS_STORAGE_KEY);
      if (stored) {
        const jobs: RecentAiJob[] = JSON.parse(stored);
        return jobs.slice(0, limit);
      }
    } catch {
      // Ignore error
    }
    return [];
  }

  public async getPromptTemplates(): Promise<PromptTemplate[]> {
    return [...this.promptTemplates];
  }

  public exportMarkdown(content: string, filename: string): void {
    this.downloadBlob(content, `${filename}.md`, 'text/markdown');
  }

  public downloadResponse(content: string, filename: string, format: 'md' | 'txt' | 'json'): void {
    let mimeType = 'text/plain';
    let outputStr = content;

    if (format === 'md') {
      mimeType = 'text/markdown';
    } else if (format === 'json') {
      mimeType = 'application/json';
      outputStr = JSON.stringify({ exportedAt: new Date().toISOString(), text: content }, null, 2);
    }

    this.downloadBlob(outputStr, `${filename}.${format}`, mimeType);
  }

  private downloadBlob(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  private getFavoriteIdsFromStorage(): string[] {
    try {
      const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Ignore
    }
    return ['gemini-chat', 'document-chat'];
  }

  private saveConversations(conversations: AiConversation[]): void {
    try {
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore
    }
  }

  private addRecentJob(job: RecentAiJob): void {
    this.getRecentJobs(50).then((jobs) => {
      const updated = [job, ...jobs.filter((j) => j.id !== job.id)].slice(0, 20);
      try {
        localStorage.setItem(RECENT_JOBS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
    });
  }

  private getToolName(toolId: AiToolId): string {
    const tool = this.tools.find((t) => t.id === toolId);
    return tool ? tool.name : 'AI Tool';
  }
}

export const aiService = AiService.getInstance();
