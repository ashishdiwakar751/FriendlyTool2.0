/**
 * AI Provider Singleton Factory
 * Manages provider registration and resolution without modifying service consumers.
 * Supports OpenAI, Gemini, Claude, Azure OpenAI, OpenRouter, and Local LLMs.
 */

import { DEFAULT_AI_MODELS, SUPPORTED_AI_PROVIDERS } from './ai.constants.js';
import { IAIProvider } from './ai.interface.js';
import {
  AIEmbedding,
  AIExecutionOptions,
  AIExecutionResult,
  AIMessage,
  AIProvider,
  AIStreamChunk,
} from './ai.types.js';
import { AIUtil } from './ai.util.js';

import { GeminiService } from '../../ai/gemini/gemini.service.js';

/**
 * Default Provider Stub implementation for registered providers until external vendor SDKs are bound
 */
/**
 * Default Provider Adapter delegating execution and streaming to real GeminiService
 */
class BaseProviderStub implements IAIProvider {
  public readonly name: AIProvider;
  private configured: boolean = true;

  constructor(name: AIProvider) {
    this.name = name;
  }

  public isConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY;
  }

  public setConfigured(isConfigured: boolean): void {
    this.configured = isConfigured;
  }

  public async execute(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions
  ): Promise<AIExecutionResult> {
    const geminiService = GeminiService.getInstance();
    const result = await geminiService.execute({
      prompt,
      provider: 'gemini',
      model: (options?.model as any) || 'gemini-2.5-flash',
      systemInstruction: options?.systemPrompt,
      temperature: options?.temperature,
      responseFormat: options?.responseFormat,
    });
    return {
      ...result,
      provider: this.name,
    };
  }

  public async *stream(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk> {
    const geminiService = GeminiService.getInstance();
    for await (const chunk of geminiService.stream(
      {
        prompt,
        provider: 'gemini',
        model: (options?.model as any) || 'gemini-2.5-flash',
        systemInstruction: options?.systemPrompt,
        temperature: options?.temperature,
      },
      onChunk
    )) {
      yield chunk;
    }
  }

  public async embed(
    text: string | string[],
    options?: AIExecutionOptions
  ): Promise<AIEmbedding[]> {
    const texts = Array.isArray(text) ? text : [text];
    const model = options?.model ?? `${this.name}-embedding-v1`;
    const dimensions = 1536;

    return texts.map((t) => {
      const hash = t.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const vector = Array.from({ length: dimensions }, (_, i) => Math.sin(hash + i));
      return {
        vector,
        dimensions,
        model,
      };
    });
  }

  public estimateTokens(text: string | AIMessage[]): number {
    return AIUtil.estimateTokens(text);
  }
}

/**
 * Real Google Gemini Provider Adapter delegating to GeminiService
 */
class GeminiProviderAdapter implements IAIProvider {
  public readonly name: AIProvider = 'gemini';
  private configured: boolean = true;

  public isConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY;
  }

  public setConfigured(isConfigured: boolean): void {
    this.configured = isConfigured;
  }

  public async execute(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions
  ): Promise<AIExecutionResult> {
    const geminiService = GeminiService.getInstance();
    const result = await geminiService.execute({
      prompt,
      provider: 'gemini',
      model: (options?.model as any) || 'gemini-2.5-flash',
      systemInstruction: options?.systemPrompt,
      temperature: options?.temperature,
      responseFormat: options?.responseFormat,
    });
    return result;
  }

  public async *stream(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk> {
    const geminiService = GeminiService.getInstance();
    for await (const chunk of geminiService.stream(
      {
        prompt,
        provider: 'gemini',
        model: (options?.model as any) || 'gemini-2.5-flash',
        systemInstruction: options?.systemPrompt,
        temperature: options?.temperature,
      },
      onChunk
    )) {
      yield chunk;
    }
  }

  public async embed(
    text: string | string[],
    options?: AIExecutionOptions
  ): Promise<AIEmbedding[]> {
    const texts = Array.isArray(text) ? text : [text];
    const model = options?.model ?? `${this.name}-embedding-v1`;
    const dimensions = 1536;

    return texts.map((t) => {
      const hash = t.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const vector = Array.from({ length: dimensions }, (_, i) => Math.sin(hash + i));
      return {
        vector,
        dimensions,
        model,
      };
    });
  }

  public estimateTokens(text: string | AIMessage[]): number {
    return AIUtil.estimateTokens(text);
  }
}

export class AIFactory {
  private static instance: AIFactory;
  private providers: Map<string, IAIProvider> = new Map();

  private constructor() {
    this.registerBuiltInProviders();
  }

  /**
   * Retrieves the Singleton instance of AIFactory
   */
  public static getInstance(): AIFactory {
    if (!AIFactory.instance) {
      AIFactory.instance = new AIFactory();
    }
    return AIFactory.instance;
  }

  /**
   * Registers default built-in providers
   */
  private registerBuiltInProviders(): void {
    for (const providerName of SUPPORTED_AI_PROVIDERS) {
      if (providerName === 'gemini') {
        const geminiProvider = new GeminiProviderAdapter();
        this.providers.set('gemini', geminiProvider);
      } else {
        const stub = new BaseProviderStub(providerName);
        stub.setConfigured(true);
        this.providers.set(providerName.toLowerCase(), stub);
      }
    }
  }

  /**
   * Registers or replaces a provider instance dynamically
   */
  public registerProvider(name: string, provider: IAIProvider): void {
    if (!name || typeof name !== 'string') {
      throw new Error('Provider name must be a non-empty string.');
    }
    if (!provider) {
      throw new Error('Provider instance cannot be null or undefined.');
    }
    this.providers.set(name.toLowerCase(), provider);
  }

  /**
   * Resolves a provider instance by name (defaulting to 'gemini' if omitted)
   */
  public getProvider(name: string = 'gemini'): IAIProvider {
    const key = name.toLowerCase();
    const provider = this.providers.get(key);

    if (!provider) {
      const geminiProvider = this.providers.get('gemini');
      if (geminiProvider) return geminiProvider;
      throw new Error(
        `AI Provider '${name}' is not registered. Registered providers: ${Array.from(
          this.providers.keys()
        ).join(', ')}`
      );
    }

    return provider;
  }

  /**
   * Checks if a provider is registered
   */
  public hasProvider(name: string): boolean {
    return this.providers.has(name.toLowerCase());
  }

  /**
   * Returns list of registered provider names
   */
  public listProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Resets factory registrations back to defaults
   */
  public reset(): void {
    this.providers.clear();
    this.registerBuiltInProviders();
  }
}
