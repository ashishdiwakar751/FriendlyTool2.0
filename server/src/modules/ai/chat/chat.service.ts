/**
 * Global Document Chat Engine - Service
 * Business logic ONLY.
 * Reuses Global AI Foundation, Gemini Integration, Global OCR Pipeline,
 * Global Translation Engine, Global Summarization Engine, Storage Engine,
 * History Engine, Execution Engine, Download Engine.
 * Does NOT duplicate chat logic.
 * Phase 8.6 — Document Chat Engine
 */

import crypto from 'node:crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { AIService } from '../ai.service.js';
import { AIValidatorUtil } from '../ai-validator.util.js';
import { GeminiService } from '../gemini/gemini.service.js';
import { GlobalOcrPipelineService } from '../ocr/ocr.service.js';
import { TranslationService } from '../translation/translation.service.js';
import { SummarizationService } from '../summarization/summarization.service.js';
import { AIMessage, AITokenUsage } from '../ai.types.js';
import { IChatRepository, IChatService } from './chat.interface.js';
import { chatRepository } from './chat.repository.js';
import {
  ChatCitation,
  ChatContextChunk,
  ChatInputFile,
  ChatMessageRecord,
  ChatOptions,
  ChatProvider,
  ChatRequestPayload,
  ChatResult,
  ChatSessionRecord,
  ChatSourceInput,
  ChatSourceType,
  ChatValidationResult,
  IVectorSearchAdapter,
} from './chat.types.js';

const MAX_INPUT_BYTES = 100 * 1024 * 1024; // 100MB limit

const VALID_PROVIDERS: Set<string> = new Set([
  'gemini',
  'openai',
  'claude',
  'azure',
  'openrouter',
  'local',
]);

/**
 * Default In-Memory Vector Search Adapter (Abstraction layer for future vector stores)
 */
class MemoryVectorSearchAdapter implements IVectorSearchAdapter {
  private store: Map<string, ChatContextChunk[]> = new Map();

  public async indexChunks(sessionId: string, chunks: ChatContextChunk[]): Promise<void> {
    const existing = this.store.get(sessionId) || [];
    this.store.set(sessionId, [...existing, ...chunks]);
  }

  public async search(sessionId: string, query: string, topK: number = 5): Promise<ChatContextChunk[]> {
    const chunks = this.store.get(sessionId) || [];
    if (chunks.length === 0) return [];

    const keywords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    if (keywords.length === 0) return chunks.slice(0, topK);

    const scored = chunks.map((chunk) => {
      const lower = chunk.text.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (lower.includes(kw)) score += 1;
      }
      return { chunk, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK).map((s) => s.chunk);
  }
}

export class ChatService implements IChatService {
  private repository: IChatRepository;
  private aiService: AIService;
  private aiValidator: AIValidatorUtil;
  private geminiService: GeminiService;
  private ocrPipeline: GlobalOcrPipelineService;
  private translationService: TranslationService;
  private summarizationService: SummarizationService;
  private downloadService: DownloadService;
  private vectorStoreAdapter: IVectorSearchAdapter;

  constructor(
    repository?: IChatRepository,
    aiService?: AIService,
    aiValidator?: AIValidatorUtil,
    geminiService?: GeminiService,
    ocrPipeline?: GlobalOcrPipelineService,
    translationService?: TranslationService,
    summarizationService?: SummarizationService,
    downloadService?: DownloadService,
    vectorStoreAdapter?: IVectorSearchAdapter
  ) {
    this.repository = repository ?? chatRepository;
    this.aiService = aiService ?? new AIService();
    this.aiValidator = aiValidator ?? new AIValidatorUtil();
    this.geminiService = geminiService ?? new GeminiService();
    this.ocrPipeline = ocrPipeline ?? new GlobalOcrPipelineService();
    this.translationService = translationService ?? new TranslationService();
    this.summarizationService = summarizationService ?? new SummarizationService();
    this.downloadService = downloadService ?? DownloadService.getInstance();
    this.vectorStoreAdapter = vectorStoreAdapter ?? new MemoryVectorSearchAdapter();
  }

  public setVectorStoreAdapter(adapter: IVectorSearchAdapter): void {
    this.vectorStoreAdapter = adapter;
  }

  /**
   * Main Document Chat Execution Workflow
   */
  public async chat(
    payload: ChatRequestPayload,
    files?: ChatInputFile[],
    userId?: string,
    ip?: string,
    device?: string,
    browser?: string
  ): Promise<ChatResult> {
    const startTime = Date.now();

    // 1. Validation
    const validation = this.validateRequest(payload, files);
    if (!validation.valid) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, validation.error || 'Invalid chat request');
    }

    // 2. Ensure or retrieve session
    const options = payload.options || {};
    const provider: ChatProvider = options.provider || 'gemini';
    const model = options.model || 'gemini-2.5-flash';
    let session = options.sessionId
      ? await this.repository.getSessionById(options.sessionId)
      : null;

    if (session && session.userId && session.userId !== userId) {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Unauthorized: You do not have permission to access this chat session.');
    }

    if (!session) {
      session = await this.repository.createSession({
        sessionId: options.sessionId || `chat_${crypto.randomUUID()}`,
        userId: userId || null,
        title: payload.question.slice(0, 50) || 'Document Chat',
        provider,
        model,
        sourceType: payload.sources?.[0]?.type || 'text',
      });
    }

    const sessionId = session.sessionId;

    // 3. Extract & Chunk Source Documents
    const sourceChunks = await this.extractAndChunkSources(payload.sources, files);
    if (sourceChunks.length > 0) {
      await this.vectorStoreAdapter.indexChunks(sessionId, sourceChunks);
    }

    // 4. Retrieve Relevant Context Chunks
    const topK = options.maxContextChunks || 5;
    const retrievedChunks = await this.vectorStoreAdapter.search(sessionId, payload.question, topK);

    // 5. Retrieve Conversation Memory (History)
    const maxHistory = options.maxHistoryMessages || 10;
    const historyMessages = await this.repository.getSessionMessages(sessionId, maxHistory);

    // 6. Build Prompt & Memory Messages
    const systemPrompt = this.buildSystemPrompt(retrievedChunks, options.systemPrompt);
    const formattedMessages = this.buildMessagePayload(
      systemPrompt,
      historyMessages,
      payload.question
    );

    // 7. Execute AI Generation with Fallback & Retry
    const executionResult = await this.executeAIWithFallback(
      formattedMessages,
      provider,
      model,
      options
    );

    const answer = executionResult.content;
    const durationMs = Date.now() - startTime;
    const tokenUsage = executionResult.usage || { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

    // 8. Generate Citations & Source References
    const citations = this.generateCitations(retrievedChunks);

    // 9. Persist User Question and Assistant Response
    const userMsgId = `msg_${crypto.randomUUID()}`;
    await this.repository.addMessage({
      messageId: userMsgId,
      sessionId,
      role: 'user',
      content: payload.question,
      tokenUsage: { promptTokens: tokenUsage.promptTokens, completionTokens: 0, totalTokens: tokenUsage.promptTokens },
      durationMs: 0,
    });

    const assistantMsgId = `msg_${crypto.randomUUID()}`;
    await this.repository.addMessage({
      messageId: assistantMsgId,
      sessionId,
      role: 'assistant',
      content: answer,
      citations,
      tokenUsage,
      durationMs,
    });

    // 10. Record Usage
    await this.repository.recordUsage({
      sessionId,
      provider,
      model,
      promptTokens: tokenUsage.promptTokens,
      completionTokens: tokenUsage.completionTokens,
      totalTokens: tokenUsage.totalTokens,
      durationMs,
      status: 'completed',
      userId,
    });

    // 11. Transcript Export & Download URL Generation if requested
    let downloadUrl: string | null = null;
    let signedDownloadToken: string | null = null;

    if (options.exportTranscript) {
      const exportResult = await this.generateTranscriptExport(sessionId, payload.question, answer, citations);
      downloadUrl = exportResult.downloadUrl;
      signedDownloadToken = exportResult.signedToken;
    }

    // 12. Record Processing History
    await this.repository.recordHistory({
      userId: userId || null,
      toolName: 'Global Document Chat Engine',
      sessionId,
      source: session.sourceType,
      provider,
      model,
      question: payload.question,
      answerCharCount: answer.length,
      processingTimeMs: durationMs,
      tokenUsage,
      downloadUrl,
      signedDownloadToken,
      ipAddress: ip || null,
      device: device || null,
      browser: browser || null,
    });

    return {
      sessionId,
      question: payload.question,
      answer,
      referencedSources: citations,
      provider,
      model,
      tokenUsage,
      processingTime: durationMs,
      metadata: {
        totalChunksIndexed: sourceChunks.length,
        retrievedChunkCount: retrievedChunks.length,
        historyTurnCount: historyMessages.length,
      },
      downloadUrl,
      signedDownloadToken,
    };
  }

  /**
   * Streaming Document Chat Support
   */
  public async streamChat(
    payload: ChatRequestPayload,
    files: ChatInputFile[] | undefined,
    onChunk: (chunk: string) => void,
    userId?: string,
    ip?: string,
    device?: string,
    browser?: string
  ): Promise<ChatResult> {
    const startTime = Date.now();

    const validation = this.validateRequest(payload, files);
    if (!validation.valid) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, validation.error || 'Invalid stream chat request');
    }

    const options = payload.options || {};
    const provider: ChatProvider = options.provider || 'gemini';
    const model = options.model || 'gemini-2.5-flash';

    let session = options.sessionId
      ? await this.repository.getSessionById(options.sessionId)
      : null;

    if (!session) {
      session = await this.repository.createSession({
        sessionId: options.sessionId || `chat_${crypto.randomUUID()}`,
        userId: userId || null,
        title: payload.question.slice(0, 50) || 'Document Chat Stream',
        provider,
        model,
        sourceType: payload.sources?.[0]?.type || 'text',
      });
    }

    const sessionId = session.sessionId;
    const sourceChunks = await this.extractAndChunkSources(payload.sources, files);
    if (sourceChunks.length > 0) {
      await this.vectorStoreAdapter.indexChunks(sessionId, sourceChunks);
    }

    const topK = options.maxContextChunks || 5;
    const retrievedChunks = await this.vectorStoreAdapter.search(sessionId, payload.question, topK);
    const historyMessages = await this.repository.getSessionMessages(sessionId, options.maxHistoryMessages || 10);

    const systemPrompt = this.buildSystemPrompt(retrievedChunks, options.systemPrompt);
    const formattedMessages = this.buildMessagePayload(
      systemPrompt,
      historyMessages,
      payload.question
    );

    let fullAnswer = '';
    const stream = await this.aiService.stream(formattedMessages, { provider, model });
    for await (const chunk of stream) {
      if (chunk.content) {
        fullAnswer += chunk.content;
        onChunk(chunk.content);
      }
    }

    const durationMs = Date.now() - startTime;
    const tokenUsage: AITokenUsage = {
      promptTokens: this.aiValidator.estimateTokens(JSON.stringify(formattedMessages)),
      completionTokens: this.aiValidator.estimateTokens(fullAnswer),
      totalTokens: 0,
    };
    tokenUsage.totalTokens = tokenUsage.promptTokens + tokenUsage.completionTokens;

    const citations = this.generateCitations(retrievedChunks);

    await this.repository.addMessage({
      messageId: `msg_${crypto.randomUUID()}`,
      sessionId,
      role: 'user',
      content: payload.question,
      tokenUsage: { promptTokens: tokenUsage.promptTokens, completionTokens: 0, totalTokens: tokenUsage.promptTokens },
      durationMs: 0,
    });

    await this.repository.addMessage({
      messageId: `msg_${crypto.randomUUID()}`,
      sessionId,
      role: 'assistant',
      content: fullAnswer,
      citations,
      tokenUsage,
      durationMs,
    });

    await this.repository.recordUsage({
      sessionId,
      provider,
      model,
      promptTokens: tokenUsage.promptTokens,
      completionTokens: tokenUsage.completionTokens,
      totalTokens: tokenUsage.totalTokens,
      durationMs,
      status: 'completed',
      userId,
    });

    await this.repository.recordHistory({
      userId: userId || null,
      toolName: 'Global Document Chat Engine',
      sessionId,
      source: session.sourceType,
      provider,
      model,
      question: payload.question,
      answerCharCount: fullAnswer.length,
      processingTimeMs: durationMs,
      tokenUsage,
      ipAddress: ip || null,
      device: device || null,
      browser: browser || null,
    });

    return {
      sessionId,
      question: payload.question,
      answer: fullAnswer,
      referencedSources: citations,
      provider,
      model,
      tokenUsage,
      processingTime: durationMs,
      metadata: { streaming: true },
    };
  }

  public async createSession(
    title?: string,
    userId?: string,
    provider?: ChatProvider,
    model?: string
  ): Promise<ChatSessionRecord> {
    const sessionId = `chat_${crypto.randomUUID()}`;
    return this.repository.createSession({
      sessionId,
      userId: userId || null,
      title: title || 'New Chat Session',
      provider: provider || 'gemini',
      model: model || 'gemini-2.5-flash',
      sourceType: 'text',
    });
  }

  public async getSession(
    sessionId: string,
    userId?: string
  ): Promise<{ session: ChatSessionRecord; messages: ChatMessageRecord[] } | null> {
    const session = await this.repository.getSessionById(sessionId);
    if (!session) return null;
    if (session.userId && session.userId !== userId) {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Unauthorized: You do not have permission to access this chat session.');
    }
    const messages = await this.repository.getSessionMessages(sessionId);
    return { session, messages };
  }

  public async listSessions(userId?: string): Promise<ChatSessionRecord[]> {
    return this.repository.listSessions(userId);
  }

  public async deleteSession(sessionId: string, userId?: string): Promise<boolean> {
    const session = await this.repository.getSessionById(sessionId);
    if (session && session.userId && session.userId !== userId) {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Unauthorized: You do not have permission to access this chat session.');
    }
    return this.repository.deleteSession(sessionId);
  }

  public validateRequest(payload: ChatRequestPayload, files?: ChatInputFile[]): ChatValidationResult {
    if (!payload || typeof payload !== 'object') {
      return { valid: false, error: 'Request body must be a valid object' };
    }

    if (!payload.question || typeof payload.question !== 'string' || !payload.question.trim()) {
      return { valid: false, error: 'Question cannot be empty' };
    }

    if (payload.options?.provider && !VALID_PROVIDERS.has(payload.options.provider)) {
      return { valid: false, error: `Invalid provider: ${payload.options.provider}` };
    }

    let totalSizeBytes = 0;
    if (files && files.length > 0) {
      for (const f of files) {
        totalSizeBytes += f.size || f.buffer?.length || 0;
      }
    }

    if (payload.sources && Array.isArray(payload.sources)) {
      for (const s of payload.sources) {
        if (s.content) {
          totalSizeBytes += Buffer.byteLength(s.content, 'utf-8');
        }
      }
    }

    if (totalSizeBytes > MAX_INPUT_BYTES) {
      return {
        valid: false,
        error: `Input size exceeds maximum limit of 100MB (current: ${(totalSizeBytes / (1024 * 1024)).toFixed(2)}MB)`,
      };
    }

    if (payload.sources && payload.sources.length === 0 && (!files || files.length === 0) && !payload.sessionId) {
      // Empty document without session context
      // Note: User can ask general questions or session-based questions
    }

    return { valid: true };
  }

  // --- Internal Helper Methods ---

  private async extractAndChunkSources(
    sources?: ChatSourceInput[],
    files?: ChatInputFile[]
  ): Promise<ChatContextChunk[]> {
    const chunks: ChatContextChunk[] = [];
    let sourceIndex = 0;

    // Process attached files
    if (files && files.length > 0) {
      for (const file of files) {
        sourceIndex++;
        const filename = file.originalname || `File ${sourceIndex}`;
        const mimetype = file.mimetype || '';
        let extractedText = '';

        if (mimetype.startsWith('image/')) {
          const ocrResult = await this.ocrPipeline.processOcr({
            file,
            options: { mode: 'fast' },
          });
          extractedText = ocrResult.extractedText;
        } else {
          extractedText = file.buffer.toString('utf-8');
        }

        if (extractedText.trim()) {
          const fileChunks = this.chunkText(extractedText, sourceIndex, filename, 'pdf');
          chunks.push(...fileChunks);
        }
      }
    }

    // Process explicit sources array
    if (sources && sources.length > 0) {
      for (const source of sources) {
        sourceIndex++;
        const sourceName = source.name || `Source ${sourceIndex}`;
        let text = source.content || '';

        if (!text && source.file) {
          text = source.file.buffer.toString('utf-8');
        }

        if (text.trim()) {
          const sourceChunks = this.chunkText(text, sourceIndex, sourceName, source.type || 'text');
          chunks.push(...sourceChunks);
        }
      }
    }

    return chunks;
  }

  private chunkText(
    text: string,
    sourceIndex: number,
    sourceName: string,
    sourceType: ChatSourceType,
    chunkSizeChar: number = 1000,
    overlapChar: number = 200
  ): ChatContextChunk[] {
    const chunks: ChatContextChunk[] = [];
    let start = 0;
    let chunkSeq = 1;

    while (start < text.length) {
      const end = Math.min(start + chunkSizeChar, text.length);
      const chunkText = text.slice(start, end);
      const tokenCount = Math.ceil(chunkText.length / 4);

      chunks.push({
        id: `chk_${sourceIndex}_${chunkSeq++}`,
        sourceIndex,
        sourceName,
        sourceType,
        text: chunkText,
        tokenCount,
        startChar: start,
        endChar: end,
      });

      if (end >= text.length) break;
      start += chunkSizeChar - overlapChar;
    }

    return chunks;
  }

  private buildSystemPrompt(retrievedChunks: ChatContextChunk[], customSystemPrompt?: string): string {
    let contextBlock = '';

    if (retrievedChunks.length > 0) {
      contextBlock = retrievedChunks
        .map(
          (c) =>
            `[Source #${c.sourceIndex}: ${c.sourceName} | Chunk ID: ${c.id}]\n${c.text}`
        )
        .join('\n\n---\n\n');
    } else {
      contextBlock = 'No document context attached.';
    }

    const defaultPrompt =
      'You are a helpful and intelligent Document Chat Assistant. Answer the user question accurately based on the provided document context. Include citations or source references where appropriate.';

    return `${customSystemPrompt || defaultPrompt}\n\n=== DOCUMENT CONTEXT ===\n${contextBlock}\n========================`;
  }

  private buildMessagePayload(
    systemPrompt: string,
    history: ChatMessageRecord[],
    currentQuestion: string
  ): AIMessage[] {
    const messages: AIMessage[] = [{ role: 'system', content: systemPrompt }];

    for (const h of history) {
      messages.push({
        role: h.role === 'user' ? 'user' : 'assistant',
        content: h.content,
      });
    }

    messages.push({ role: 'user', content: currentQuestion });
    return messages;
  }

  private async executeAIWithFallback(
    messages: AIMessage[],
    provider: ChatProvider,
    model: string,
    options: ChatOptions
  ) {
    const primaryOptions = {
      provider,
      model,
      temperature: options.temperature ?? 0.7,
      maxTokens: options.maxTokens ?? 2048,
      topP: options.topP ?? 0.9,
    };

    try {
      return await this.aiService.execute(messages, primaryOptions);
    } catch (err: any) {
      if (options.fallbackProviders && options.fallbackProviders.length > 0) {
        for (const fallback of options.fallbackProviders) {
          try {
            return await this.aiService.execute(messages, {
              ...primaryOptions,
              provider: fallback,
            });
          } catch {
            continue;
          }
        }
      }
      throw err;
    }
  }

  private generateCitations(retrievedChunks: ChatContextChunk[]): ChatCitation[] {
    return retrievedChunks.map((chunk) => ({
      id: `cit_${crypto.randomUUID().slice(0, 8)}`,
      sourceIndex: chunk.sourceIndex,
      sourceName: chunk.sourceName,
      sourceType: chunk.sourceType,
      chunkId: chunk.id,
      pageNumber: chunk.pageNumber,
      snippet: chunk.text.slice(0, 150) + '...',
      relevanceScore: 0.95,
    }));
  }

  private async generateTranscriptExport(
    sessionId: string,
    question: string,
    answer: string,
    citations: ChatCitation[]
  ): Promise<{ downloadUrl: string; signedToken: string }> {
    const transcriptContent = `# Chat Transcript Session: ${sessionId}\n\n**Question:** ${question}\n\n**Answer:**\n${answer}\n\n## Sources & Citations\n${citations
      .map((c) => `- [Source #${c.sourceIndex}] ${c.sourceName}: "${c.snippet}"`)
      .join('\n')}`;

    const filename = `chat_transcript_${sessionId}.md`;
    const buffer = Buffer.from(transcriptContent, 'utf-8');

    const storageAdapter = StorageFactory.getStorageAdapter();
    const storedFile = await storageAdapter.uploadFile({
      fileBuffer: buffer,
      fileName: filename,
      mimeType: 'text/markdown',
    });

    const tokenPayload = this.downloadService.generateDownloadToken({
      fileId: storedFile.fileId || sessionId,
      filename,
      mimeType: 'text/markdown',
      size: buffer.length,
      downloadUrl: storedFile.url,
      expiresIn: 3600,
    });

    return {
      downloadUrl: storedFile.url,
      signedToken: tokenPayload.token,
    };
  }
}

export const chatService = new ChatService();

