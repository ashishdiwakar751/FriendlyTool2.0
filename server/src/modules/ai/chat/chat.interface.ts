/**
 * Global Document Chat Engine - Interfaces
 * Contract definitions for ChatRepository, ChatService, and Provider Adapters.
 * Phase 8.6 — Document Chat Engine
 */

import {
  ChatContextChunk,
  ChatInputFile,
  ChatMessageRecord,
  ChatProvider,
  ChatRequestPayload,
  ChatResult,
  ChatSessionRecord,
  ChatUsageRecord,
  ChatHistoryRecord,
  ChatValidationResult,
  IVectorSearchAdapter,
} from './chat.types.js';

export interface IChatRepository {
  createSession(data: Partial<ChatSessionRecord>): Promise<ChatSessionRecord>;
  getSessionById(sessionId: string): Promise<ChatSessionRecord | null>;
  listSessions(userId?: string, limit?: number, skip?: number): Promise<ChatSessionRecord[]>;
  updateSession(sessionId: string, data: Partial<ChatSessionRecord>): Promise<ChatSessionRecord | null>;
  deleteSession(sessionId: string): Promise<boolean>;
  addMessage(data: Partial<ChatMessageRecord>): Promise<ChatMessageRecord>;
  getSessionMessages(sessionId: string, limit?: number): Promise<ChatMessageRecord[]>;
  recordUsage(data: Partial<ChatUsageRecord>): Promise<ChatUsageRecord>;
  recordHistory(data: Partial<ChatHistoryRecord>): Promise<ChatHistoryRecord>;
}

export interface IChatService {
  chat(
    payload: ChatRequestPayload,
    files?: ChatInputFile[],
    userId?: string,
    ip?: string,
    device?: string,
    browser?: string
  ): Promise<ChatResult>;

  streamChat(
    payload: ChatRequestPayload,
    files: ChatInputFile[] | undefined,
    onChunk: (chunk: string) => void,
    userId?: string,
    ip?: string,
    device?: string,
    browser?: string
  ): Promise<ChatResult>;

  createSession(
    title?: string,
    userId?: string,
    provider?: ChatProvider,
    model?: string
  ): Promise<ChatSessionRecord>;

  getSession(
    sessionId: string
  ): Promise<{ session: ChatSessionRecord; messages: ChatMessageRecord[] } | null>;

  listSessions(userId?: string): Promise<ChatSessionRecord[]>;

  deleteSession(sessionId: string): Promise<boolean>;

  validateRequest(payload: ChatRequestPayload, files?: ChatInputFile[]): ChatValidationResult;

  setVectorStoreAdapter(adapter: IVectorSearchAdapter): void;
}
