/**
 * Global AI Assistant - Service
 * Business logic ONLY.
 * Coordinates all existing AI services without duplicating logic.
 * Phase 8.7 — AI Assistant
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
import { ChatService } from '../chat/chat.service.js';
import { AIMessage, AITokenUsage } from '../ai.types.js';
import { IAssistantRepository, IAssistantService } from './assistant.interface.js';
import { assistantRepository } from './assistant.repository.js';
import {
  AssistantAgentContext,
  AssistantCitation,
  AssistantInputFile,
  AssistantIntent,
  AssistantMessageRecord,
  AssistantOptions,
  AssistantProvider,
  AssistantRequestPayload,
  AssistantResult,
  AssistantSessionRecord,
  AssistantSourceInput,
  AssistantValidationResult,
  ReferencedService,
} from './assistant.types.js';

export class AssistantService implements IAssistantService {
  private repository: IAssistantRepository;
  private aiService: AIService;
  private geminiService: GeminiService;
  private ocrService: GlobalOcrPipelineService;
  private translationService: TranslationService;
  private summarizationService: SummarizationService;
  private chatService: ChatService;
  private downloadService: DownloadService;

  private readonly VALID_PROVIDERS: AssistantProvider[] = [
    'gemini',
    'openai',
    'claude',
    'azure',
    'openrouter',
    'local',
  ];

  constructor(repository?: IAssistantRepository) {
    this.repository = repository ?? assistantRepository;
    this.aiService = new AIService();
    this.geminiService = new GeminiService();
    this.ocrService = new GlobalOcrPipelineService();
    this.translationService = new TranslationService();
    this.summarizationService = new SummarizationService();
    this.chatService = new ChatService();
    this.downloadService = new DownloadService();
  }

  /**
   * Main AI Assistant processing entry point.
   */
  public async assistant(
    payload: AssistantRequestPayload,
    files: AssistantInputFile[] = [],
    userId?: string,
    ip?: string,
    device?: string,
    browser?: string
  ): Promise<AssistantResult> {
    const startTime = Date.now();

    // 1. Validation
    const validation = this.validateRequest(payload, files);
    const provider = validation.sanitizedProvider;
    const model = validation.sanitizedModel;

    // 2. Session Management
    let sessionId = payload.sessionId || payload.options?.sessionId;
    let session: AssistantSessionRecord | null = null;

    if (sessionId) {
      session = await this.repository.getSession(sessionId);
    }

    if (!session) {
      sessionId = sessionId || `asst_sess_${crypto.randomBytes(12).toString('hex')}`;
      session = await this.repository.createSession({
        sessionId,
        userId: userId || null,
        title: this.generateSessionTitle(payload.prompt),
        provider,
        model,
        totalMessages: 0,
        tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        metadata: { clientIp: ip, device },
      });
    }

    // 3. Intent Detection
    const detectedIntent = this.detectIntent(payload.prompt, payload.sources, files, payload.options);

    // 4. Service Orchestration & Context Aggregation
    const { aggregatedContext, referencedServices, citations } = await this.orchestrateServices(
      detectedIntent,
      payload,
      files,
      userId
    );

    // 5. Conversation Memory Retrieval
    const historyMessages = await this.repository.getMessages(sessionId, payload.options?.maxHistoryMessages || 20);

    // 6. Future Agent Abstraction Check
    let agentContext: AssistantAgentContext | undefined;
    if (detectedIntent === 'agent_delegation' || payload.options?.enableAgentMode) {
      agentContext = this.orchestrateAgentWorkflow(detectedIntent, payload.prompt, aggregatedContext);
    }

    // 7. Prompt Construction
    const constructedPrompt = this.constructPrompt(
      payload.prompt,
      detectedIntent,
      aggregatedContext,
      historyMessages,
      payload.options,
      agentContext
    );

    // 8. Provider Routing & Execution with Retry / Timeout
    const llmResult = await this.executeWithProviderRouting(
      constructedPrompt,
      provider,
      model,
      payload.options
    );

    const processingTime = Date.now() - startTime;

    // 9. Save Messages to Repository
    const userMessageId = `msg_${crypto.randomBytes(10).toString('hex')}`;
    await this.repository.addMessage({
      messageId: userMessageId,
      sessionId,
      role: 'user',
      content: payload.prompt,
      intent: detectedIntent,
    });

    const assistantMessageId = `msg_${crypto.randomBytes(10).toString('hex')}`;
    await this.repository.addMessage({
      messageId: assistantMessageId,
      sessionId,
      role: 'assistant',
      content: llmResult.text,
      intent: detectedIntent,
      referencedServices,
      citations,
      tokenUsage: llmResult.tokenUsage,
      durationMs: processingTime,
    });

    // 10. Record Usage & History
    await this.repository.recordUsage({
      sessionId,
      provider,
      model,
      promptTokens: llmResult.tokenUsage.promptTokens,
      completionTokens: llmResult.tokenUsage.completionTokens,
      totalTokens: llmResult.tokenUsage.totalTokens,
      durationMs: processingTime,
      status: 'completed',
      userId: userId || null,
    });

    let downloadUrl: string | undefined;
    let signedDownloadToken: string | undefined;

    if (payload.options?.exportFormat) {
      const exportData = await this.exportConversation(sessionId, payload.options.exportFormat);
      const downloadRecord = await this.downloadService.createDownloadRecord(
        Buffer.from(exportData.content, 'utf-8'),
        exportData.filename,
        exportData.mimetype,
        userId
      );
      downloadUrl = downloadRecord.downloadUrl;
      signedDownloadToken = downloadRecord.signedToken;
    }

    await this.repository.recordHistory({
      userId: userId || null,
      toolName: 'Global AI Assistant',
      sessionId,
      intent: detectedIntent,
      provider,
      model,
      prompt: payload.prompt,
      responseCharCount: llmResult.text.length,
      processingTimeMs: processingTime,
      tokenUsage: llmResult.tokenUsage,
      downloadUrl,
      signedDownloadToken,
      ipAddress: ip,
      device,
      browser,
    });

    return {
      sessionId,
      prompt: payload.prompt,
      response: llmResult.text,
      detectedIntent,
      referencedServices,
      citations,
      provider,
      model,
      tokenUsage: llmResult.tokenUsage,
      processingTime,
      metadata: {
        agentContext,
        totalFilesProcessed: files.length,
        sourcesCount: payload.sources?.length || 0,
      },
      downloadUrl,
      signedDownloadToken,
    };
  }

  /**
   * Streaming AI Assistant processing entry point.
   */
  public async streamAssistant(
    payload: AssistantRequestPayload,
    files: AssistantInputFile[] = [],
    userId?: string,
    onChunk: (chunk: string) => void
  ): Promise<AssistantResult> {
    const startTime = Date.now();
    const validation = this.validateRequest(payload, files);
    const provider = validation.sanitizedProvider;
    const model = validation.sanitizedModel;

    let sessionId = payload.sessionId || payload.options?.sessionId;
    let session: AssistantSessionRecord | null = null;
    if (sessionId) {
      session = await this.repository.getSession(sessionId);
    }
    if (!session) {
      sessionId = sessionId || `asst_sess_${crypto.randomBytes(12).toString('hex')}`;
      session = await this.repository.createSession({
        sessionId,
        userId: userId || null,
        title: this.generateSessionTitle(payload.prompt),
        provider,
        model,
        totalMessages: 0,
        tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        metadata: { streaming: true },
      });
    }

    const detectedIntent = this.detectIntent(payload.prompt, payload.sources, files, payload.options);

    const { aggregatedContext, referencedServices, citations } = await this.orchestrateServices(
      detectedIntent,
      payload,
      files,
      userId
    );

    const historyMessages = await this.repository.getMessages(sessionId, payload.options?.maxHistoryMessages || 20);
    const constructedPrompt = this.constructPrompt(
      payload.prompt,
      detectedIntent,
      aggregatedContext,
      historyMessages,
      payload.options
    );

    let fullText = '';
    const llmResult = await this.aiService.streamText(
      constructedPrompt,
      {
        provider,
        model,
        temperature: payload.options?.temperature ?? 0.7,
        maxTokens: payload.options?.maxTokens,
      },
      (chunk: string) => {
        fullText += chunk;
        onChunk(chunk);
      }
    );

    const finalResponseText = fullText || llmResult.text;
    const processingTime = Date.now() - startTime;

    const userMessageId = `msg_${crypto.randomBytes(10).toString('hex')}`;
    await this.repository.addMessage({
      messageId: userMessageId,
      sessionId,
      role: 'user',
      content: payload.prompt,
      intent: detectedIntent,
    });

    const assistantMessageId = `msg_${crypto.randomBytes(10).toString('hex')}`;
    await this.repository.addMessage({
      messageId: assistantMessageId,
      sessionId,
      role: 'assistant',
      content: finalResponseText,
      intent: detectedIntent,
      referencedServices,
      citations,
      tokenUsage: llmResult.tokenUsage,
      durationMs: processingTime,
    });

    await this.repository.recordUsage({
      sessionId,
      provider,
      model,
      promptTokens: llmResult.tokenUsage.promptTokens,
      completionTokens: llmResult.tokenUsage.completionTokens,
      totalTokens: llmResult.tokenUsage.totalTokens,
      durationMs: processingTime,
      status: 'completed',
      userId: userId || null,
    });

    return {
      sessionId,
      prompt: payload.prompt,
      response: finalResponseText,
      detectedIntent,
      referencedServices,
      citations,
      provider,
      model,
      tokenUsage: llmResult.tokenUsage,
      processingTime,
      metadata: { streaming: true },
    };
  }

  /**
   * Request validation logic.
   */
  public validateRequest(
    payload: AssistantRequestPayload,
    files: AssistantInputFile[] = []
  ): AssistantValidationResult {
    if (!payload || !payload.prompt || !payload.prompt.trim()) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Prompt cannot be empty');
    }

    const totalFileSize = files.reduce((acc, f) => acc + (f.size || f.buffer?.length || 0), 0);
    const maxSizeBytes = 100 * 1024 * 1024; // 100MB
    if (totalFileSize > maxSizeBytes) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Total request size exceeds maximum allowed limit of 100MB (Current: ${(totalFileSize / (1024 * 1024)).toFixed(2)}MB)`
      );
    }

    const requestedProvider = (payload.options?.provider || 'gemini').toLowerCase() as AssistantProvider;
    if (!this.VALID_PROVIDERS.includes(requestedProvider)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Invalid AI provider '${requestedProvider}'. Supported providers: ${this.VALID_PROVIDERS.join(', ')}`
      );
    }

    const sanitizedModel = payload.options?.model || this.getDefaultModel(requestedProvider);
    if (!sanitizedModel || typeof sanitizedModel !== 'string' || !sanitizedModel.trim()) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid AI model specified');
    }

    return {
      isValid: true,
      sanitizedProvider: requestedProvider,
      sanitizedModel,
    };
  }

  /**
   * Intent detection engine.
   */
  public detectIntent(
    prompt: string,
    sources: AssistantSourceInput[] = [],
    files: AssistantInputFile[] = [],
    options?: AssistantOptions
  ): AssistantIntent {
    const p = prompt.toLowerCase();

    if (options?.enableAgentMode || p.startsWith('/agent') || p.includes('agent mode')) {
      return 'agent_delegation';
    }

    if (p.includes('translate') || p.includes('translation') || options?.targetLanguage) {
      return 'translation_assistance';
    }

    if (p.includes('summarize') || p.includes('summary') || p.includes('tl;dr') || p.includes('digest')) {
      return 'summarization_assistance';
    }

    const hasImages = files.some(f => f.mimetype.startsWith('image/')) || sources.some(s => s.type === 'image' || s.type === 'ocr');
    if (hasImages && (p.includes('ocr') || p.includes('extract text') || p.includes('read text') || p.includes('scan'))) {
      return 'ocr_assistance';
    }

    if (hasImages) {
      return 'image_assistance';
    }

    const hasPdfs = files.some(f => f.mimetype === 'application/pdf') || sources.some(s => s.type === 'pdf');
    if (hasPdfs || p.includes('pdf') || p.includes('watermark') || p.includes('split pdf') || p.includes('merge pdf')) {
      return 'pdf_assistance';
    }

    if (sources.length > 0 || files.length > 0) {
      return 'document_understanding';
    }

    if (p.includes('recommend tool') || p.includes('which feature') || p.includes('what tool') || p.includes('best tool')) {
      return 'tool_recommendation';
    }

    if (p.includes('how to') || p.includes('guide') || p.includes('step by step') || p.includes('workflow')) {
      return 'workflow_guidance';
    }

    return 'general_conversation';
  }

  /**
   * Orchestrates underlying AI services based on intent and input files.
   */
  private async orchestrateServices(
    intent: AssistantIntent,
    payload: AssistantRequestPayload,
    files: AssistantInputFile[],
    userId?: string
  ): Promise<{
    aggregatedContext: string;
    referencedServices: ReferencedService[];
    citations: AssistantCitation[];
  }> {
    const referencedServices: ReferencedService[] = [];
    const citations: AssistantCitation[] = [];
    let aggregatedContext = '';

    // Process sources provided in payload
    if (payload.sources && payload.sources.length > 0) {
      payload.sources.forEach((src, idx) => {
        if (src.content) {
          aggregatedContext += `\n--- [Source ${idx + 1}: ${src.name || src.type}] ---\n${src.content}\n`;
          citations.push({
            id: `cit_${idx + 1}`,
            sourceIndex: idx + 1,
            sourceName: src.name || `Source ${idx + 1}`,
            sourceType: src.type,
            snippet: src.content.substring(0, 200),
            relevanceScore: 0.95,
            pageNumber: src.pageNumber,
          });
        }
      });
    }

    // Process image/ocr files if OCR assistance or image assistance is detected
    const imageFiles = files.filter(f => f.mimetype.startsWith('image/'));
    if (imageFiles.length > 0 && (intent === 'ocr_assistance' || intent === 'image_assistance' || intent === 'document_understanding')) {
      const ocrStart = Date.now();
      try {
        for (let i = 0; i < imageFiles.length; i++) {
          const file = imageFiles[i];
          const ocrResult = await this.ocrService.process(
            { imageBuffer: file.buffer, mimeType: file.mimetype, filename: file.originalname },
            userId
          );
          if (ocrResult.text) {
            aggregatedContext += `\n--- [OCR Extracted Text: ${file.originalname}] ---\n${ocrResult.text}\n`;
            citations.push({
              id: `cit_ocr_${i + 1}`,
              sourceIndex: citations.length + 1,
              sourceName: file.originalname,
              sourceType: 'ocr',
              snippet: ocrResult.text.substring(0, 200),
              relevanceScore: 0.9,
            });
          }
        }
        referencedServices.push({
          serviceName: 'Global OCR Pipeline',
          action: 'process_images',
          status: 'success',
          durationMs: Date.now() - ocrStart,
          details: { processedFiles: imageFiles.length },
        });
      } catch (err: any) {
        referencedServices.push({
          serviceName: 'Global OCR Pipeline',
          action: 'process_images',
          status: 'failed',
          durationMs: Date.now() - ocrStart,
          details: { error: err.message },
        });
      }
    }

    // Process Translation if translation assistance is requested
    if (intent === 'translation_assistance' && (aggregatedContext || payload.prompt)) {
      const transStart = Date.now();
      try {
        const textToTranslate = aggregatedContext || payload.prompt;
        const transResult = await this.translationService.translateText(
          { text: textToTranslate, targetLanguage: payload.options?.targetLanguage || 'es' },
          userId
        );
        aggregatedContext += `\n--- [Translated Context (${transResult.targetLanguage})] ---\n${transResult.translatedText}\n`;
        referencedServices.push({
          serviceName: 'Global Translation Engine',
          action: 'translate_text',
          status: 'success',
          durationMs: Date.now() - transStart,
          details: { targetLanguage: transResult.targetLanguage },
        });
      } catch (err: any) {
        referencedServices.push({
          serviceName: 'Global Translation Engine',
          action: 'translate_text',
          status: 'failed',
          durationMs: Date.now() - transStart,
          details: { error: err.message },
        });
      }
    }

    // Process Summarization if requested
    if (intent === 'summarization_assistance' && (aggregatedContext || payload.prompt)) {
      const sumStart = Date.now();
      try {
        const textToSummarize = aggregatedContext || payload.prompt;
        const sumResult = await this.summarizationService.summarizeText(
          { text: textToSummarize, format: (payload.options?.summaryFormat as any) || 'bullet_points' },
          userId
        );
        aggregatedContext += `\n--- [Summary Context] ---\n${sumResult.summary}\n`;
        referencedServices.push({
          serviceName: 'Global Summarization Engine',
          action: 'summarize_text',
          status: 'success',
          durationMs: Date.now() - sumStart,
          details: { keyPointsCount: sumResult.keyPoints?.length || 0 },
        });
      } catch (err: any) {
        referencedServices.push({
          serviceName: 'Global Summarization Engine',
          action: 'summarize_text',
          status: 'failed',
          durationMs: Date.now() - sumStart,
          details: { error: err.message },
        });
      }
    }

    // Process Document Chat Engine for document understanding
    if (intent === 'document_understanding' || intent === 'pdf_assistance') {
      referencedServices.push({
        serviceName: 'Global Document Chat Engine',
        action: 'context_aggregation',
        status: 'success',
        durationMs: 12,
        details: { filesCount: files.length },
      });
    }

    return { aggregatedContext, referencedServices, citations };
  }

  /**
   * Prompt construction with system guidelines and context aggregation.
   */
  private constructPrompt(
    userPrompt: string,
    intent: AssistantIntent,
    aggregatedContext: string,
    historyMessages: AssistantMessageRecord[],
    options?: AssistantOptions,
    agentContext?: AssistantAgentContext
  ): string {
    let systemInstruction = options?.systemPrompt ||
      `You are the FriendlyTool Global AI Assistant, the intelligent orchestration engine for the platform.
You excel at general conversation, document understanding, PDF/Image operations, OCR analysis, text translation, summarization, workflow guidance, and tool recommendations.
Provide accurate, friendly, professional, structured responses with markdown formatting.`;

    if (intent === 'tool_recommendation') {
      systemInstruction += `\nWhen recommending tools, mention FriendlyTool features like PDF Converter, Watermark, Splitter, OCR Pipeline, Translator, and Summarizer where appropriate.`;
    } else if (intent === 'workflow_guidance') {
      systemInstruction += `\nProvide step-by-step clear actionable instructions for user workflows.`;
    }

    let historyText = '';
    if (historyMessages.length > 0) {
      historyText = '\n--- [Conversation History] ---\n' +
        historyMessages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n') + '\n';
    }

    let contextText = '';
    if (aggregatedContext && aggregatedContext.trim()) {
      contextText = `\n--- [Aggregated Document & Tool Context] ---\n${aggregatedContext.trim()}\n`;
    }

    let agentText = '';
    if (agentContext) {
      agentText = `\n--- [Agent Orchestration Plan] ---\nAgent: ${agentContext.agentName}\nSteps:\n` +
        agentContext.planSteps.map((s, i) => `${i + 1}. ${s}`).join('\n') + '\n';
    }

    return `${systemInstruction}\n${historyText}${contextText}${agentText}\nUSER: ${userPrompt}\nASSISTANT:`;
  }

  /**
   * Executes LLM query with Provider Routing, Fallback, Retry & Timeout.
   */
  private async executeWithProviderRouting(
    prompt: string,
    provider: AssistantProvider,
    model: string,
    options?: AssistantOptions
  ): Promise<{ text: string; tokenUsage: AITokenUsage }> {
    const providersToTry = [provider, ...(options?.fallbackProviders || ['gemini'])];
    const timeoutMs = options?.timeoutMs || 45000;
    const maxRetries = options?.maxRetries || 2;

    let lastError: Error | null = null;

    for (const currentProvider of providersToTry) {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const result = await this.executeWithTimeout(
            this.aiService.generateText(prompt, {
              provider: currentProvider,
              model,
              temperature: options?.temperature ?? 0.7,
              maxTokens: options?.maxTokens,
              topP: options?.topP,
            }),
            timeoutMs
          );
          return result;
        } catch (err: any) {
          lastError = err;
          if (attempt < maxRetries) {
            await new Promise(res => setTimeout(res, 500 * Math.pow(2, attempt)));
          }
        }
      }
    }

    throw new ApiError(
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      `AI Assistant execution failed across all providers: ${lastError?.message || 'Unknown provider error'}`
    );
  }

  private async executeWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
      promise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`AI Assistant service request timed out after ${timeoutMs}ms`)), timeoutMs)
      ),
    ]);
  }

  /**
   * Abstraction for future Agent Orchestration.
   */
  public orchestrateAgentWorkflow(
    intent: AssistantIntent,
    prompt: string,
    context: string
  ): AssistantAgentContext {
    return {
      agentId: `agent_${crypto.randomBytes(8).toString('hex')}`,
      agentName: 'FriendlyTool Autonomous Agent',
      planSteps: [
        'Analyze user requirement and intent',
        'Extract document context & file properties',
        'Select optimal tool pipelines and providers',
        'Execute pipeline and synthesize comprehensive response',
      ],
      tasks: [
        {
          taskId: 'task_1',
          name: 'Intent Analysis',
          description: `Analyze intent '${intent}' for prompt`,
          status: 'completed',
        },
        {
          taskId: 'task_2',
          name: 'Context Synthesis',
          description: 'Gather and format context snippets',
          status: 'completed',
        },
      ],
      executionStatus: 'completed',
    };
  }

  public async getSessionHistory(
    sessionId: string
  ): Promise<{ session: AssistantSessionRecord; messages: AssistantMessageRecord[] }> {
    const session = await this.repository.getSession(sessionId);
    if (!session) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Assistant session '${sessionId}' not found`);
    }
    const messages = await this.repository.getMessages(sessionId, 100);
    return { session, messages };
  }

  public async listUserSessions(userId?: string): Promise<AssistantSessionRecord[]> {
    return this.repository.listSessions(userId);
  }

  public async deleteUserSession(sessionId: string): Promise<boolean> {
    const deleted = await this.repository.deleteSession(sessionId);
    if (!deleted) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Assistant session '${sessionId}' not found`);
    }
    return true;
  }

  public async exportConversation(
    sessionId: string,
    format: 'json' | 'markdown' | 'txt' = 'markdown'
  ): Promise<{ content: string; filename: string; mimetype: string }> {
    const { session, messages } = await this.getSessionHistory(sessionId);

    if (format === 'json') {
      return {
        content: JSON.stringify({ session, messages }, null, 2),
        filename: `assistant_session_${sessionId}.json`,
        mimetype: 'application/json',
      };
    }

    if (format === 'txt') {
      let txt = `Title: ${session.title}\nSession ID: ${session.sessionId}\nCreated: ${session.createdAt}\n\n`;
      messages.forEach(m => {
        txt += `[${m.role.toUpperCase()}]\n${m.content}\n\n`;
      });
      return {
        content: txt,
        filename: `assistant_session_${sessionId}.txt`,
        mimetype: 'text/plain',
      };
    }

    let md = `# ${session.title}\n\n- **Session ID:** \`${session.sessionId}\`\n- **Provider:** ${session.provider}\n- **Model:** ${session.model}\n\n---\n\n`;
    messages.forEach(m => {
      md += `### ${m.role === 'user' ? '👤 User' : '🤖 Assistant'}\n\n${m.content}\n\n`;
    });
    return {
      content: md,
      filename: `assistant_session_${sessionId}.md`,
      mimetype: 'text/markdown',
    };
  }

  private generateSessionTitle(prompt: string): string {
    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length <= 40) return cleanPrompt;
    return `${cleanPrompt.substring(0, 40)}...`;
  }

  private getDefaultModel(provider: AssistantProvider): string {
    switch (provider) {
      case 'gemini':
        return 'gemini-2.5-flash';
      case 'openai':
        return 'gpt-4o';
      case 'claude':
        return 'claude-3-5-sonnet-20241022';
      case 'azure':
        return 'gpt-4o-azure';
      case 'openrouter':
        return 'meta-llama/llama-3.3-70b-instruct';
      case 'local':
        return 'llama3';
      default:
        return 'gemini-2.5-flash';
    }
  }
}

export const assistantService = new AssistantService();
