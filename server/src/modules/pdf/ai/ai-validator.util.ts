/**
 * AI Foundation Validator Utility
 * Validates prompts, provider configurations, model specifications, context sizes, and response structures.
 */

import { MAX_CONTEXT_SIZE, MAX_PROMPT_SIZE, SUPPORTED_AI_PROVIDERS } from './ai.constants.js';
import { IAIValidator } from './ai.interface.js';
import { AIExecutionResult, AIMessage } from './ai.types.js';
import { AIUtil } from './ai.util.js';

export class AIValidatorUtil implements IAIValidator {
  /**
   * Validates prompt content (string or message list) for non-emptiness and size boundaries
   */
  public validatePrompt(prompt: string | AIMessage[]): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!prompt) {
      errors.push('Prompt cannot be null or undefined.');
      return { isValid: false, errors };
    }

    if (typeof prompt === 'string') {
      if (prompt.trim().length === 0) {
        errors.push('Prompt text cannot be empty.');
      }
      if (prompt.length > MAX_PROMPT_SIZE.MAX_PROMPT_CHARS) {
        errors.push(
          `Prompt text length (${prompt.length}) exceeds maximum limit of ${MAX_PROMPT_SIZE.MAX_PROMPT_CHARS} characters.`
        );
      }
    } else if (Array.isArray(prompt)) {
      if (prompt.length === 0) {
        errors.push('Message list cannot be empty.');
      }
      for (let i = 0; i < prompt.length; i++) {
        const msg = prompt[i];
        if (!msg.role) {
          errors.push(`Message at index ${i} is missing a role.`);
        }
        if (msg.content === undefined || msg.content === null) {
          errors.push(`Message at index ${i} has null or undefined content.`);
        }
      }
    } else {
      errors.push('Invalid prompt format. Expected string or array of AIMessage objects.');
    }

    const estimatedTokens = AIUtil.estimateTokens(prompt);
    if (estimatedTokens > MAX_PROMPT_SIZE.MAX_PROMPT_TOKENS) {
      errors.push(
        `Estimated token count (${estimatedTokens}) exceeds maximum prompt token limit of ${MAX_PROMPT_SIZE.MAX_PROMPT_TOKENS}.`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates if provider string is supported
   */
  public validateProvider(provider: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!provider || provider.trim().length === 0) {
      errors.push('Provider name cannot be empty.');
    } else if (!SUPPORTED_AI_PROVIDERS.includes(provider as any)) {
      errors.push(
        `Unsupported provider: '${provider}'. Supported providers are: ${SUPPORTED_AI_PROVIDERS.join(', ')}.`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates model selection for a given provider
   */
  public validateModel(provider: string, model: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    const providerRes = this.validateProvider(provider);
    if (!providerRes.isValid) {
      errors.push(...providerRes.errors);
    }

    if (!model || model.trim().length === 0) {
      errors.push('Model specification cannot be empty.');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates conversation messages context and size against token budget
   */
  public validateContext(
    messages: AIMessage[],
    maxTokens: number = MAX_CONTEXT_SIZE.MAX_CONTEXT_TOKENS
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!Array.isArray(messages)) {
      errors.push('Context messages must be an array.');
      return { isValid: false, errors };
    }

    if (messages.length > MAX_CONTEXT_SIZE.MAX_MESSAGES) {
      errors.push(
        `Context message count (${messages.length}) exceeds maximum allowable messages (${MAX_CONTEXT_SIZE.MAX_MESSAGES}).`
      );
    }

    const estimatedTokens = AIUtil.estimateTokens(messages);
    if (estimatedTokens > maxTokens) {
      errors.push(
        `Context token count (${estimatedTokens}) exceeds maximum budget of ${maxTokens} tokens.`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates response output and JSON format if requested
   */
  public validateResponse(
    result: AIExecutionResult,
    expectedFormat?: 'text' | 'json'
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!result) {
      errors.push('Execution result cannot be null or undefined.');
      return { isValid: false, errors };
    }

    if (expectedFormat === 'json') {
      if (result.json !== undefined && result.json !== null) {
        // Valid json object already parsed
        return { isValid: true, errors: [] };
      }
      try {
        JSON.parse(result.text);
      } catch {
        errors.push('Failed to parse response text as valid JSON.');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
