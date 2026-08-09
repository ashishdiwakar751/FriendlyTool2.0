/**
 * AI PDF Chat Module - Interface
 * Interface definitions for Repository and Service components.
 * Phase 6.18.4 - AI Chat with PDF
 */

import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import {
  ChatInputFile,
  ChatOptions,
  ChatResult,
  ChatSession,
  ChatValidationResult,
} from './chat.types.js';

export interface IChatRepository {
  saveSession(session: ChatSession): Promise<ChatSession>;
  getSession(conversationId: string): Promise<ChatSession | null>;
  deleteSession(conversationId: string): Promise<boolean>;
  createOutputFile(data: Partial<IFile>): Promise<IFile>;
  createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob>;
  createHistoryEntry(data: Partial<IHistory>): Promise<IHistory>;
}

export interface IChatService {
  validateInputs(
    file?: ChatInputFile,
    options?: ChatOptions
  ): Promise<ChatValidationResult>;
  chatWithPdf(
    file: ChatInputFile | undefined,
    options: ChatOptions
  ): Promise<ChatResult>;
  getSession(conversationId: string): Promise<ChatSession | null>;
}
