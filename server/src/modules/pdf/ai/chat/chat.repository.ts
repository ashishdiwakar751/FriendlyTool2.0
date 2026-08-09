/**
 * AI PDF Chat Module - Repository
 * Database operations ONLY. Contains NO business logic.
 * Phase 6.18.4 - AI Chat with PDF
 */

import { File } from '../../../../models/file.model.js';
import { ProcessingJob } from '../../../../models/processingJob.model.js';
import { History } from '../../../../models/history.model.js';
import { IFile } from '../../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../../interfaces/processingJob.interface.js';
import { IHistory } from '../../../../interfaces/history.interface.js';
import { IChatRepository } from './chat.interface.js';
import { ChatSession } from './chat.types.js';

export class ChatRepository implements IChatRepository {
  private static instance: ChatRepository;
  private readonly sessionStore: Map<string, ChatSession> = new Map();

  public static getInstance(): ChatRepository {
    if (!ChatRepository.instance) {
      ChatRepository.instance = new ChatRepository();
    }
    return ChatRepository.instance;
  }

  /**
   * Persists chat session state in session store
   */
  public async saveSession(session: ChatSession): Promise<ChatSession> {
    session.updatedAt = new Date();
    this.sessionStore.set(session.conversationId, session);
    return session;
  }

  /**
   * Retrieves chat session by conversation ID
   */
  public async getSession(conversationId: string): Promise<ChatSession | null> {
    const session = this.sessionStore.get(conversationId);
    return session ? { ...session } : null;
  }

  /**
   * Deletes chat session from session store
   */
  public async deleteSession(conversationId: string): Promise<boolean> {
    return this.sessionStore.delete(conversationId);
  }

  /**
   * Insert new output File document into database
   */
  public async createOutputFile(data: Partial<IFile>): Promise<IFile> {
    const fileDoc = new File(data);
    return fileDoc.save();
  }

  /**
   * Insert new ProcessingJob document into database
   */
  public async createProcessingJob(data: Partial<IProcessingJob>): Promise<IProcessingJob> {
    const jobDoc = new ProcessingJob(data);
    return jobDoc.save();
  }

  /**
   * Insert new History record into database
   */
  public async createHistoryEntry(data: Partial<IHistory>): Promise<IHistory> {
    const historyDoc = new History(data);
    return historyDoc.save();
  }
}

export const chatRepository = ChatRepository.getInstance();
