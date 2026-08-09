/**
 * Global AI Assistant - Interfaces
 * Repository and Service contracts for Phase 8.7 — AI Assistant.
 */

import {
  AssistantHistoryRecord,
  AssistantInputFile,
  AssistantMessageRecord,
  AssistantRequestPayload,
  AssistantResult,
  AssistantSessionRecord,
  AssistantUsageRecord,
} from './assistant.types.js';

export interface IAssistantRepository {
  createSession(data: Partial<AssistantSessionRecord>): Promise<AssistantSessionRecord>;
  getSession(sessionId: string): Promise<AssistantSessionRecord | null>;
  listSessions(userId?: string, limit?: number, offset?: number): Promise<AssistantSessionRecord[]>;
  deleteSession(sessionId: string): Promise<boolean>;
  addMessage(data: Partial<AssistantMessageRecord>): Promise<AssistantMessageRecord>;
  getMessages(sessionId: string, limit?: number): Promise<AssistantMessageRecord[]>;
  recordUsage(data: Partial<AssistantUsageRecord>): Promise<AssistantUsageRecord>;
  recordHistory(data: Partial<AssistantHistoryRecord>): Promise<AssistantHistoryRecord>;
}

export interface IAssistantService {
  assistant(
    payload: AssistantRequestPayload,
    files?: AssistantInputFile[],
    userId?: string,
    ip?: string,
    device?: string,
    browser?: string
  ): Promise<AssistantResult>;

  streamAssistant(
    payload: AssistantRequestPayload,
    files: AssistantInputFile[] | undefined,
    userId: string | undefined,
    onChunk: (chunk: string) => void
  ): Promise<AssistantResult>;

  getSessionHistory(
    sessionId: string
  ): Promise<{ session: AssistantSessionRecord; messages: AssistantMessageRecord[] }>;

  listUserSessions(userId?: string): Promise<AssistantSessionRecord[]>;

  deleteUserSession(sessionId: string): Promise<boolean>;

  exportConversation(
    sessionId: string,
    format?: 'json' | 'markdown' | 'txt'
  ): Promise<{ content: string; filename: string; mimetype: string }>;
}
