/**
 * Standalone AI Service Foundation
 * Generic reusable service for AI operations across the platform.
 * Provides ONLY reusable core methods: preparePrompt(), validate(), execute(), stream(), estimateTokens(), cleanup().
 * Free from task-specific business logic.
 */

import { DEFAULT_AI_MODELS } from './ai.constants.js';
import { AIFactory } from './ai.factory.js';
import { IAIService } from './ai.interface.js';
import {
  AIExecutionOptions,
  AIExecutionResult,
  AIMessage,
  AIStreamChunk,
} from './ai.types.js';
import { AIUtil } from './ai.util.js';
import { AIValidatorUtil } from './ai-validator.util.js';

export class AIService implements IAIService {
  private factory: AIFactory;
  private validator: AIValidatorUtil;

  constructor(factory?: AIFactory, validator?: AIValidatorUtil) {
    this.factory = factory ?? AIFactory.getInstance();
    this.validator = validator ?? new AIValidatorUtil();
  }

  /**
   * Prepares and structures prompt messages with system prompts and options
   */
  public preparePrompt(
    prompt: string | AIMessage[],
    systemPrompt?: string,
    options?: AIExecutionOptions
  ): AIMessage[] {
    const effectiveSystemPrompt = systemPrompt ?? options?.systemPrompt;

    if (typeof prompt === 'string') {
      return AIUtil.buildPromptMessages(effectiveSystemPrompt, prompt);
    }

    if (Array.isArray(prompt)) {
      const messages = [...prompt];
      if (effectiveSystemPrompt) {
        const existingSystemIndex = messages.findIndex((m) => m.role === 'system');
        if (existingSystemIndex >= 0) {
          messages[existingSystemIndex] = {
            role: 'system',
            content: `${effectiveSystemPrompt}\n\n${messages[existingSystemIndex].content}`,
          };
        } else {
          messages.unshift({
            role: 'system',
            content: effectiveSystemPrompt,
          });
        }
      }
      return messages;
    }

    return [];
  }

  /**
   * Validates prompts, execution options, providers, and models prior to execution
   */
  public async validate(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    const promptRes = this.validator.validatePrompt(prompt);
    if (!promptRes.isValid) {
      errors.push(...promptRes.errors);
    }

    const providerName = options?.provider ?? 'gemini';
    const providerRes = this.validator.validateProvider(providerName);
    if (!providerRes.isValid) {
      errors.push(...providerRes.errors);
    }

    const modelName = options?.model ?? DEFAULT_AI_MODELS[providerName] ?? 'default';
    const modelRes = this.validator.validateModel(providerName, modelName);
    if (!modelRes.isValid) {
      errors.push(...modelRes.errors);
    }

    if (Array.isArray(prompt)) {
      const contextRes = this.validator.validateContext(prompt);
      if (!contextRes.isValid) {
        errors.push(...contextRes.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Executes a prompt through the resolved AI provider adapter
   */
  public async execute(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions
  ): Promise<AIExecutionResult> {
    const preparedPrompt = this.preparePrompt(prompt, undefined, options);
    const validation = await this.validate(preparedPrompt, options);

    if (!validation.isValid) {
      throw new Error(`AI Execution validation failed: ${validation.errors.join('; ')}`);
    }

    const providerName = options?.provider ?? 'gemini';
    const provider = this.factory.getProvider(providerName);

    const executeOperation = () => provider.execute(preparedPrompt, options);

    const result = options?.timeoutMs
      ? await AIUtil.withTimeout(executeOperation(), options.timeoutMs)
      : await executeOperation();

    if (options?.responseFormat === 'json') {
      const formatValidation = this.validator.validateResponse(result, 'json');
      if (!formatValidation.isValid) {
        throw new Error(`AI Response validation failed: ${formatValidation.errors.join('; ')}`);
      }
    }

    return result;
  }

  /**
   * Streams responses from the resolved AI provider chunk by chunk
   */
  public async *stream(
    prompt: string | AIMessage[],
    options?: AIExecutionOptions,
    onChunk?: (chunk: AIStreamChunk) => void
  ): AsyncIterable<AIStreamChunk> {
    const preparedPrompt = this.preparePrompt(prompt, undefined, options);
    const validation = await this.validate(preparedPrompt, options);

    if (!validation.isValid) {
      throw new Error(`AI Streaming validation failed: ${validation.errors.join('; ')}`);
    }

    const providerName = options?.provider ?? 'gemini';
    const provider = this.factory.getProvider(providerName);

    for await (const chunk of provider.stream(preparedPrompt, options, onChunk)) {
      yield chunk;
    }
  }

  /**
   * Estimates token usage for input prompt string or message array
   */
  public estimateTokens(text: string | AIMessage[]): number {
    return AIUtil.estimateTokens(text);
  }

  /**
   * Cleans up transient AI resources or memory state
   */
  public async cleanup(): Promise<void> {
    return Promise.resolve();
  }
}
