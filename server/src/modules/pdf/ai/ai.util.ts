/**
 * AI Foundation Utilities
 * Reusable helper functions for prompt building, conversation formatting, token estimation, chunking, and memory.
 */

import { randomUUID } from 'node:crypto';
import { AIMessage } from './ai.types.js';

export class AIUtil {
  /**
   * Builds a structured array of AIMessages from system prompt, user prompt, and context
   */
  public static buildPromptMessages(
    systemPrompt?: string,
    userPrompt?: string,
    context?: string
  ): AIMessage[] {
    const messages: AIMessage[] = [];

    if (systemPrompt && systemPrompt.trim().length > 0) {
      messages.push({
        role: 'system',
        content: systemPrompt.trim(),
      });
    }

    let combinedUserContent = '';
    if (context && context.trim().length > 0) {
      combinedUserContent += `Context:\n${context.trim()}\n\n`;
    }
    if (userPrompt && userPrompt.trim().length > 0) {
      combinedUserContent += userPrompt.trim();
    }

    if (combinedUserContent.length > 0) {
      messages.push({
        role: 'user',
        content: combinedUserContent,
      });
    }

    return messages;
  }

  /**
   * Formats a message list into a readable conversation transcript string
   */
  public static formatConversation(messages: AIMessage[]): string {
    return messages
      .map((msg) => `[${msg.role.toUpperCase()}]: ${msg.content}`)
      .join('\n\n');
  }

  /**
   * Estimates token count (~4 characters per token average + structural overhead per message)
   */
  public static estimateTokens(textOrMessages: string | AIMessage[]): number {
    if (typeof textOrMessages === 'string') {
      if (!textOrMessages) return 0;
      return Math.ceil(textOrMessages.length / 4);
    }

    if (!Array.isArray(textOrMessages) || textOrMessages.length === 0) {
      return 0;
    }

    let totalTokens = 0;
    for (const msg of textOrMessages) {
      // 4 tokens overhead per message structural wrapper
      totalTokens += 4;
      if (msg.content) {
        totalTokens += Math.ceil(msg.content.length / 4);
      }
      if (msg.name) {
        totalTokens += Math.ceil(msg.name.length / 4);
      }
    }
    return totalTokens;
  }

  /**
   * Chunks a given string into token-bounded pieces with optional overlap
   */
  public static chunkText(
    text: string,
    maxTokensPerChunk = 2000,
    overlapTokens = 200
  ): string[] {
    if (!text || text.trim().length === 0) {
      return [];
    }

    const approxCharsPerChunk = maxTokensPerChunk * 4;
    const approxOverlapChars = overlapTokens * 4;

    if (text.length <= approxCharsPerChunk) {
      return [text];
    }

    const chunks: string[] = [];
    let startIndex = 0;

    while (startIndex < text.length) {
      let endIndex = startIndex + approxCharsPerChunk;
      if (endIndex < text.length) {
        // Try to break at paragraph or space boundary
        const lastNewline = text.lastIndexOf('\n', endIndex);
        if (lastNewline > startIndex + approxCharsPerChunk * 0.7) {
          endIndex = lastNewline + 1;
        } else {
          const lastSpace = text.lastIndexOf(' ', endIndex);
          if (lastSpace > startIndex + approxCharsPerChunk * 0.7) {
            endIndex = lastSpace + 1;
          }
        }
      } else {
        endIndex = text.length;
      }

      const chunk = text.slice(startIndex, endIndex);
      if (chunk.trim().length > 0) {
        chunks.push(chunk);
      }

      if (endIndex >= text.length) {
        break;
      }

      startIndex = Math.max(startIndex + 1, endIndex - approxOverlapChars);
    }

    return chunks;
  }

  /**
   * Merges primary context and secondary contexts within a token limit budget
   */
  public static mergeContexts(
    primaryContext: string,
    secondaryContexts: string[],
    maxTokens = 8000
  ): string {
    const primaryTokens = AIUtil.estimateTokens(primaryContext);
    let currentTokens = primaryTokens;
    const merged: string[] = [primaryContext];

    for (const sec of secondaryContexts) {
      const secTokens = AIUtil.estimateTokens(sec);
      if (currentTokens + secTokens <= maxTokens) {
        merged.push(sec);
        currentTokens += secTokens;
      } else {
        const remainingTokens = maxTokens - currentTokens;
        if (remainingTokens > 50) {
          const truncated = sec.slice(0, remainingTokens * 4);
          merged.push(truncated);
        }
        break;
      }
    }

    return merged.join('\n\n---\n\n');
  }

  /**
   * Generates a unique UUID v4 string for AI tracking or conversations
   */
  public static generateAIUuid(): string {
    return randomUUID();
  }

  /**
   * Estimates memory consumption in bytes for processing given messages or text
   */
  public static estimateMemoryUsage(textOrMessages: string | AIMessage[]): number {
    const charCount =
      typeof textOrMessages === 'string'
        ? textOrMessages.length
        : textOrMessages.reduce((sum, m) => sum + (m.content ? m.content.length : 0), 0);

    // Baseline allocation + estimated string memory (2 bytes/char in V8) + buffer overhead multiplier (x3)
    return 1024 * 1024 + charCount * 2 * 3;
  }
}
