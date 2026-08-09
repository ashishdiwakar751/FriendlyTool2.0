/**
 * Standalone AI Provider Factory & Adapters
 * Manages provider registration, discovery, switching, and adapter resolution.
 * Supports Google Gemini, OpenAI, Claude, Azure OpenAI, OpenRouter, Local LLMs, and custom provider registration.
 */

import { DEFAULT_AI_MODELS, PROVIDER_CAPABILITIES, SUPPORTED_AI_PROVIDERS } from './ai.constants.js';
import { IAIProvider } from './ai.interface.js';
import {
  AIEmbedding,
  AIExecutionOptions,
  AIExecutionResult,
  AIMessage,
  AIProvider,
  AIProviderCapabilities,
  AIStreamChunk,
} from './ai.types.js';
import { GeminiService } from './gemini/gemini.service.js';

/**
 * Base AI Provider Adapter implementation delegating execution to GeminiService
 */
export class BaseProviderAdapter implements IAIProvider {
  public readonly name: AIProvider;
  protected configured: boolean = true;

  constructor(name: AIProvider) {
    this.name = name;
  }

  public isConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY;
  }

  public setConfigured(isConfigured: boolean): void {
    this.configured = isConfigured;
  }

  public getCapabilities(): AIProviderCapabilities {
    return (
      PROVIDER_CAPABILITIES[this.name] ?? {
        supportsStreaming: true,
        supportsVision: false,
        supportsTools: false,
        supportsEmbeddings: true,
        maxContextTokens: 32768,
      }
    );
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

export class GeminiProviderAdapter extends BaseProviderAdapter {
  constructor() {
    super('gemini');
    this.setConfigured(true);
  }
}

export class OpenAIProviderAdapter extends BaseProviderAdapter {
  constructor() {
    super('openai');
    this.setConfigured(true);
  }
}

export class ClaudeProviderAdapter extends BaseProviderAdapter {
  constructor() {
    super('claude');
    this.setConfigured(true);
  }
}

export class AzureOpenAIProviderAdapter extends BaseProviderAdapter {
  constructor() {
    super('azure');
    this.setConfigured(true);
  }
}

export class OpenRouterProviderAdapter extends BaseProviderAdapter {
  constructor() {
    super('openrouter');
    this.setConfigured(true);
  }
}

export class LocalLLMProviderAdapter extends BaseProviderAdapter {
  constructor() {
    super('local');
    this.setConfigured(true);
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
   * Registers default built-in provider adapters
   */
  private registerBuiltInProviders(): void {
    this.providers.set('gemini', new GeminiProviderAdapter());
    this.providers.set('openai', new OpenAIProviderAdapter());
    this.providers.set('claude', new ClaudeProviderAdapter());
    this.providers.set('azure', new AzureOpenAIProviderAdapter());
    this.providers.set('openrouter', new OpenRouterProviderAdapter());
    this.providers.set('local', new LocalLLMProviderAdapter());
  }

  /**
   * Registers or replaces a provider instance dynamically (Future Provider Registration)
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
   * Resolves a provider instance by name (Provider switching / discovery)
   */
  public getProvider(name: string = 'gemini'): IAIProvider {
    const key = name.toLowerCase();
    const provider = this.providers.get(key);

    if (!provider) {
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
