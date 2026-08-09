/**
 * Google Gemini AI Integration Module - Service
 * Business logic ONLY.
 * Reuses Global AI Foundation, Storage Engine, History Engine, Execution Engine, Download Engine.
 * Do NOT duplicate logic.
 * Phase 8.2 - Gemini Integration
 */

import crypto from 'node:crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { AIService } from '../ai.service.js';
import { AIUtil } from '../ai.util.js';
import { AIValidatorUtil } from '../ai-validator.util.js';
import {
  AI_RETRY_LIMITS,
  AI_TIMEOUTS,
  DEFAULT_AI_MODELS,
  PROVIDER_CAPABILITIES,
} from '../ai.constants.js';
import {
  AIMessage,
  AIProviderCapabilities,
  AIStreamChunk,
  AITokenUsage,
} from '../ai.types.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IGeminiRepository, IGeminiService } from './gemini.interface.js';
import { geminiRepository } from './gemini.repository.js';
import {
  GeminiContent,
  GeminiExecutionOptions,
  GeminiExecutionResult,
  GeminiModel,
  GeminiPart,
  GeminiValidationResult,
} from './gemini.types.js';

const SUPPORTED_GEMINI_MODELS: readonly GeminiModel[] = [
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-1.0-pro',
] as const;

export class GeminiService implements IGeminiService {
  private static instance: GeminiService;
  private readonly repository: IGeminiRepository;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly downloadService: DownloadService;

  constructor(repository?: IGeminiRepository) {
    this.repository = repository || geminiRepository;
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): GeminiService {
    if (!GeminiService.instance) {
      GeminiService.instance = new GeminiService();
    }
    return GeminiService.instance;
  }

  /**
   * Return Gemini provider capabilities from Global AI Foundation
   */
  public getCapabilities(): AIProviderCapabilities {
    return (
      PROVIDER_CAPABILITIES['gemini'] ?? {
        supportsStreaming: true,
        supportsVision: true,
        supportsTools: true,
        supportsEmbeddings: true,
        maxContextTokens: 1000000,
      }
    );
  }

  /**
   * Validates provider, model, API key, prompt, context size, token limits, timeout, and retry limits
   */
  public async validateRequest(options: GeminiExecutionOptions): Promise<GeminiValidationResult> {
    const errors: string[] = [];

    // 1. Validate Provider
    const provider = options.provider || 'gemini';
    if (provider !== 'gemini') {
      errors.push(`Invalid provider "${provider}". Only "gemini" is supported by GeminiService.`);
    }

    // 2. Validate Model
    const model = options.model || (DEFAULT_AI_MODELS['gemini'] as GeminiModel) || 'gemini-2.5-flash';
    const isSupportedModel =
      SUPPORTED_GEMINI_MODELS.includes(model as GeminiModel) ||
      (typeof model === 'string' && model.startsWith('gemini-'));
    if (!isSupportedModel) {
      errors.push(
        `Invalid Gemini model "${model}". Supported models include: ${SUPPORTED_GEMINI_MODELS.join(', ')}.`
      );
    }

    // 3. Validate API Key configuration
    const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      errors.push('Invalid provider configuration: Google Gemini API key is missing or unconfigured.');
    }

    // 4. Validate Prompt
    if (!options.prompt) {
      errors.push('Prompt content cannot be empty.');
    } else if (typeof options.prompt === 'string' && options.prompt.trim().length === 0) {
      errors.push('Prompt string cannot be empty.');
    } else if (Array.isArray(options.prompt) && options.prompt.length === 0) {
      errors.push('Prompt message array cannot be empty.');
    }

    // 5. Validate Context & Token Limits
    const estimatedPromptTokens = this.estimateTokens(options.prompt || '');
    const capabilities = this.getCapabilities();
    if (estimatedPromptTokens > capabilities.maxContextTokens) {
      errors.push(
        `Prompt token count (${estimatedPromptTokens}) exceeds maximum allowable Gemini context limit (${capabilities.maxContextTokens}).`
      );
    }

    // 6. Validate Timeout & Retry Limits
    if (options.timeoutMs !== undefined && (options.timeoutMs < 1000 || options.timeoutMs > 600000)) {
      errors.push('Timeout limit must be between 1000ms and 600000ms.');
    }
    if (options.maxRetries !== undefined && (options.maxRetries < 0 || options.maxRetries > 10)) {
      errors.push('Retry limit must be between 0 and 10.');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Main Google Gemini Request Execution Method
   */
  public async execute(options: GeminiExecutionOptions): Promise<GeminiExecutionResult> {
    const startTime = Date.now();

    // 1. Validation phase
    const validation = await this.validateRequest(options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Gemini Validation Failed: ${validation.errors.join(' | ')}`
      );
    }

    const apiKey = options.apiKey || process.env.GEMINI_API_KEY || '';
    const model = (options.model || 'gemini-2.5-flash') as GeminiModel;
    const conversationId = options.conversationId || `gemini_conv_${crypto.randomUUID()}`;
    const maxRetries = options.maxRetries ?? AI_RETRY_LIMITS.DEFAULT_MAX_RETRIES;
    const timeoutMs = options.timeoutMs ?? AI_TIMEOUTS.DEFAULT_TIMEOUT_MS;

    // 2. Build conversation and prompt parts
    const { contents, systemInstructionPart } = await this.constructPromptPayload(options, conversationId);

    // 3. Prepare payload
    const requestPayload: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        topP: options.topP ?? 0.95,
        topK: options.topK ?? 40,
        maxOutputTokens: options.maxOutputTokens ?? 8192,
        responseMimeType: options.responseFormat === 'json' ? 'application/json' : 'text/plain',
      },
    };

    if (systemInstructionPart) {
      requestPayload.systemInstruction = {
        parts: [{ text: systemInstructionPart }],
      };
    }

    if (options.tools && options.tools.length > 0) {
      requestPayload.tools = options.tools;
    }

    // 4. Execute request with retry with exponential backoff & timeout handling
    let rawResponseBody: any;
    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt <= maxRetries) {
      try {
        const executeFetch = async () => {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestPayload),
          });

          if (response.status === 429) {
            throw new Error('RATE_LIMIT_EXCEEDED: Gemini API rate limit / quota exceeded.');
          }

          if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Gemini API Error [${response.status}]: ${errText}`);
          }

          return await response.json();
        };

        rawResponseBody = await AIUtil.withTimeout(executeFetch(), timeoutMs);
        break; // Success
      } catch (err: any) {
        lastError = err;
        attempt++;
        if (attempt > maxRetries) {
          break;
        }
        // Exponential backoff calculation
        const delayMs = Math.min(
          AI_RETRY_LIMITS.INITIAL_DELAY_MS * Math.pow(AI_RETRY_LIMITS.BACKOFF_FACTOR, attempt - 1),
          AI_RETRY_LIMITS.MAX_DELAY_MS
        );
        await new Promise((res) => setTimeout(res, delayMs));
      }
    }

    const durationMs = Date.now() - startTime;

    if (!rawResponseBody && lastError) {
      // Log failed usage & processing history
      await this.logExecutionFailure(options, model, conversationId, durationMs, lastError.message);
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `Google Gemini Request Failed: ${lastError.message}`
      );
    }

    // 5. Extract text, tool calls, and finish reason from response
    const candidate = rawResponseBody?.candidates?.[0];
    const textOutput = candidate?.content?.parts?.map((p: any) => p.text || '').join('') || '';
    const finishReason = candidate?.finishReason || 'STOP';

    // Extract tool calls if any
    const toolCalls: any[] = [];
    candidate?.content?.parts?.forEach((part: any, idx: number) => {
      if (part.functionCall) {
        toolCalls.push({
          id: `call_${idx}_${Date.now()}`,
          type: 'function',
          function: {
            name: part.functionCall.name,
            arguments: JSON.stringify(part.functionCall.args || {}),
          },
        });
      }
    });

    // 6. Token usage collection
    const usageMetadata = rawResponseBody?.usageMetadata;
    const promptTokens = usageMetadata?.promptTokenCount ?? this.estimateTokens(options.prompt || '');
    const completionTokens = usageMetadata?.candidatesTokenCount ?? AIUtil.estimateTokens(textOutput);
    const totalTokens = usageMetadata?.totalTokenCount ?? promptTokens + completionTokens;

    const tokenUsage: AITokenUsage = {
      promptTokens,
      completionTokens,
      totalTokens,
    };

    // 7. Structured JSON response parsing if requested
    let parsedJson: Record<string, unknown> | Array<unknown> | undefined;
    if (options.responseFormat === 'json') {
      parsedJson = this.parseJsonOutput(textOutput);
    }

    // 8. Persist prompt history for conversation context
    const userPromptText = typeof options.prompt === 'string' ? options.prompt : AIUtil.formatConversation(options.prompt as AIMessage[]);
    await this.repository.createPromptHistory({
      conversationId,
      role: 'user',
      content: userPromptText,
    });

    await this.repository.createPromptHistory({
      conversationId,
      role: 'model',
      content: textOutput,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    });

    // 9. Persist AI Usage Log & Processing History
    await this.repository.createUsageLog({
      provider: 'gemini',
      model,
      promptTokens,
      completionTokens,
      totalTokens,
      durationMs,
      status: 'completed',
      userId: options.userId,
      conversationId,
    });

    await this.repository.createProcessingHistory({
      userId: options.userId,
      toolName: 'Google Gemini AI Integration',
      status: 'completed',
      processingTimeMs: durationMs,
      conversationId,
      inputSummary: userPromptText.slice(0, 200),
      outputSummary: textOutput.slice(0, 200),
      ipAddress: options.ipAddress,
      device: options.device,
      browser: options.browser,
    });

    return {
      provider: 'gemini',
      model,
      text: textOutput,
      json: parsedJson,
      finishReason,
      usage: tokenUsage,
      tokenCount: totalTokens,
      durationMs,
      conversationId,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      raw: rawResponseBody,
    };
  }

  /**
   * Gemini Streaming Response Execution
   */
  public async *stream(
    options: GeminiExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk> {
    const validation = await this.validateRequest(options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Gemini Streaming Validation Failed: ${validation.errors.join(' | ')}`
      );
    }

    const apiKey = options.apiKey || process.env.GEMINI_API_KEY || '';
    const model = (options.model || 'gemini-2.5-flash') as GeminiModel;
    const conversationId = options.conversationId || `gemini_conv_${crypto.randomUUID()}`;

    const { contents, systemInstructionPart } = await this.constructPromptPayload(options, conversationId);

    const requestPayload: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        topP: options.topP ?? 0.95,
        maxOutputTokens: options.maxOutputTokens ?? 8192,
      },
    };

    if (systemInstructionPart) {
      requestPayload.systemInstruction = { parts: [{ text: systemInstructionPart }] };
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok || !response.body) {
      const errText = await response.text();
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `Gemini Streaming Failed [${response.status}]: ${errText}`
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let accumulatedText = '';
    let index = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunkStr = decoder.decode(value, { stream: true });
      const lines = chunkStr.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const jsonStr = line.slice(6).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;

          try {
            const data = JSON.parse(jsonStr);
            const deltaText = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';

            if (deltaText) {
              accumulatedText += deltaText;
              const chunk: AIStreamChunk = {
                text: accumulatedText,
                delta: deltaText,
                index,
                isFinal: false,
              };

              if (onChunk) onChunk(chunk);
              yield chunk;
              index++;
            }
          } catch {
            // Ignore partial SSE chunk parse issues
          }
        }
      }
    }

    const finalChunk: AIStreamChunk = {
      text: accumulatedText,
      delta: '',
      index,
      isFinal: true,
      finishReason: 'STOP',
    };

    if (onChunk) onChunk(finalChunk);
    yield finalChunk;
  }

  /**
   * Estimate tokens for prompt string, AIMessage[], or GeminiContent[]
   */
  public estimateTokens(prompt: string | AIMessage[] | GeminiContent[]): number {
    if (typeof prompt === 'string') {
      return AIUtil.estimateTokens(prompt);
    }
    if (Array.isArray(prompt)) {
      if (prompt.length === 0) return 0;
      if ('role' in prompt[0] && 'content' in prompt[0]) {
        return AIUtil.estimateTokens(prompt as AIMessage[]);
      }
      const text = (prompt as GeminiContent[])
        .map((c) => c.parts.map((p) => p.text || '').join(' '))
        .join(' ');
      return AIUtil.estimateTokens(text);
    }
    return 0;
  }

  /**
   * Helper: Construct Gemini format prompt payload with conversation history & multimodal files
   */
  private async constructPromptPayload(
    options: GeminiExecutionOptions,
    conversationId: string
  ): Promise<{ contents: GeminiContent[]; systemInstructionPart?: string }> {
    const contents: GeminiContent[] = [];
    let systemInstructionPart: string | undefined = options.systemInstruction;

    // 1. Fetch conversation history from repository if available
    const history = await this.repository.getConversationHistory(conversationId);
    for (const record of history) {
      if (record.role === 'system') {
        systemInstructionPart = systemInstructionPart
          ? `${systemInstructionPart}\n\n${record.content}`
          : record.content;
      } else {
        contents.push({
          role: record.role === 'user' ? 'user' : 'model',
          parts: [{ text: record.content }],
        });
      }
    }

    // 2. Parse current user input parts
    const currentParts: GeminiPart[] = [];

    // Multimodal file support (future-ready)
    if (options.files && options.files.length > 0) {
      for (const file of options.files) {
        if (file.buffer && file.mimetype) {
          currentParts.push({
            inlineData: {
              mimeType: file.mimetype,
              data: file.buffer.toString('base64'),
            },
          });
        }
      }
    }

    // Main prompt text
    if (typeof options.prompt === 'string') {
      currentParts.push({ text: options.prompt });
    } else if (Array.isArray(options.prompt)) {
      for (const msg of options.prompt as AIMessage[]) {
        if (msg.role === 'system') {
          systemInstructionPart = systemInstructionPart
            ? `${systemInstructionPart}\n\n${msg.content}`
            : msg.content;
        } else {
          contents.push({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }],
          });
        }
      }
    }

    if (currentParts.length > 0) {
      contents.push({
        role: 'user',
        parts: currentParts,
      });
    }

    return { contents, systemInstructionPart };
  }

  /**
   * Safely parses JSON output from Gemini model text
   */
  private parseJsonOutput(text: string): Record<string, unknown> | Array<unknown> {
    try {
      return JSON.parse(text);
    } catch {
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (jsonMatch && jsonMatch[1]) {
        try {
          return JSON.parse(jsonMatch[1]);
        } catch {
          // Fallback
        }
      }
      return { rawResponse: text };
    }
  }

  /**
   * Logs failed executions to DB via Repository
   */
  private async logExecutionFailure(
    options: GeminiExecutionOptions,
    model: string,
    conversationId: string,
    durationMs: number,
    errorMsg: string
  ): Promise<void> {
    try {
      await this.repository.createUsageLog({
        provider: 'gemini',
        model,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        durationMs,
        status: 'failed',
        userId: options.userId,
        conversationId,
        error: errorMsg,
      });

      await this.repository.createProcessingHistory({
        userId: options.userId,
        toolName: 'Google Gemini AI Integration',
        status: 'failed',
        processingTimeMs: durationMs,
        conversationId,
        outputSummary: `Error: ${errorMsg}`,
        ipAddress: options.ipAddress,
        device: options.device,
        browser: options.browser,
      });
    } catch {
      // Ignore logging failures to preserve main error trace
    }
  }
}

export const geminiService = GeminiService.getInstance();
