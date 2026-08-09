/**
 * Global Document Chat Engine - Repository
 * Database access ONLY. Contains NO business logic.
 * Stores Conversation Sessions, Messages, Chat Usage, and Chat History.
 * Phase 8.6 — Document Chat Engine
 */

import mongoose, { Model, Schema } from 'mongoose';
import { IChatRepository } from './chat.interface.js';
import {
  ChatMessageRecord,
  ChatSessionRecord,
  ChatUsageRecord,
  ChatHistoryRecord,
} from './chat.types.js';

// --- Mongoose Schemas ---

const chatMessageSchema = new Schema<ChatMessageRecord>(
  {
    messageId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true, index: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    citations: { type: Schema.Types.Mixed, default: [] },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    durationMs: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false }
);

chatMessageSchema.index({ sessionId: 1, createdAt: 1 });

const chatSessionSchema = new Schema<ChatSessionRecord>(
  {
    sessionId: { type: String, required: true, unique: true },
    userId: { type: String, default: null, index: true },
    title: { type: String, required: true, default: 'Document Chat Session' },
    provider: { type: String, required: true, default: 'gemini' },
    model: { type: String, required: true, default: 'gemini-2.5-flash' },
    sourceType: { type: String, required: true, default: 'text' },
    totalMessages: { type: Number, required: true, default: 0 },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

chatSessionSchema.index({ userId: 1, createdAt: -1 });

const chatUsageSchema = new Schema<ChatUsageRecord>(
  {
    sessionId: { type: String, required: true, index: true },
    provider: { type: String, required: true, index: true },
    model: { type: String, required: true },
    promptTokens: { type: Number, required: true, default: 0 },
    completionTokens: { type: Number, required: true, default: 0 },
    totalTokens: { type: Number, required: true, default: 0 },
    durationMs: { type: Number, required: true, default: 0 },
    status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
    userId: { type: String, default: null, index: true },
    error: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

chatUsageSchema.index({ createdAt: -1 });

const chatHistorySchema = new Schema<ChatHistoryRecord>(
  {
    userId: { type: String, default: null, index: true },
    toolName: { type: String, required: true, default: 'Global Document Chat Engine' },
    sessionId: { type: String, required: true, index: true },
    source: { type: String, required: true, default: 'text' },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    question: { type: String, required: true },
    answerCharCount: { type: Number, required: true, default: 0 },
    processingTimeMs: { type: Number, required: true, default: 0 },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    downloadUrl: { type: String, default: null },
    signedDownloadToken: { type: String, default: null },
    ipAddress: { type: String, default: null },
    device: { type: String, default: null },
    browser: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

chatHistorySchema.index({ userId: 1, createdAt: -1 });

// --- Mongoose Models ---

const ChatMessageModel: Model<ChatMessageRecord> =
  (mongoose.models.ChatMessage as Model<ChatMessageRecord>) ||
  mongoose.model<ChatMessageRecord>('ChatMessage', chatMessageSchema);

const ChatSessionModel: Model<ChatSessionRecord> =
  (mongoose.models.ChatSession as Model<ChatSessionRecord>) ||
  mongoose.model<ChatSessionRecord>('ChatSession', chatSessionSchema);

const ChatUsageModel: Model<ChatUsageRecord> =
  (mongoose.models.ChatUsage as Model<ChatUsageRecord>) ||
  mongoose.model<ChatUsageRecord>('ChatUsage', chatUsageSchema);

const ChatHistoryModel: Model<ChatHistoryRecord> =
  (mongoose.models.ChatHistory as Model<ChatHistoryRecord>) ||
  mongoose.model<ChatHistoryRecord>('ChatHistory', chatHistorySchema);

// --- Repository Implementation ---

export class ChatRepository implements IChatRepository {
  public async createSession(data: Partial<ChatSessionRecord>): Promise<ChatSessionRecord> {
    const doc = await ChatSessionModel.create({
      sessionId: data.sessionId,
      userId: data.userId ?? null,
      title: data.title ?? 'Document Chat Session',
      provider: data.provider ?? 'gemini',
      model: data.model ?? 'gemini-2.5-flash',
      sourceType: data.sourceType ?? 'text',
      totalMessages: data.totalMessages ?? 0,
      tokenUsage: data.tokenUsage ?? { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      metadata: data.metadata ?? {},
    });
    return doc.toObject() as ChatSessionRecord;
  }

  public async getSessionById(sessionId: string): Promise<ChatSessionRecord | null> {
    const doc = await ChatSessionModel.findOne({ sessionId }).lean();
    return doc ? (doc as ChatSessionRecord) : null;
  }

  public async listSessions(
    userId?: string,
    limit: number = 50,
    skip: number = 0
  ): Promise<ChatSessionRecord[]> {
    const query = userId ? { userId } : {};
    const docs = await ChatSessionModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    return docs as ChatSessionRecord[];
  }

  public async updateSession(
    sessionId: string,
    data: Partial<ChatSessionRecord>
  ): Promise<ChatSessionRecord | null> {
    const doc = await ChatSessionModel.findOneAndUpdate(
      { sessionId },
      { $set: data },
      { new: true }
    ).lean();
    return doc ? (doc as ChatSessionRecord) : null;
  }

  public async deleteSession(sessionId: string): Promise<boolean> {
    const result = await ChatSessionModel.deleteOne({ sessionId });
    await ChatMessageModel.deleteMany({ sessionId });
    return result.deletedCount > 0;
  }

  public async addMessage(data: Partial<ChatMessageRecord>): Promise<ChatMessageRecord> {
    const doc = await ChatMessageModel.create({
      messageId: data.messageId,
      sessionId: data.sessionId,
      role: data.role,
      content: data.content,
      citations: data.citations ?? [],
      tokenUsage: data.tokenUsage ?? { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      durationMs: data.durationMs ?? 0,
    });

    await ChatSessionModel.updateOne(
      { sessionId: data.sessionId },
      {
        $inc: {
          totalMessages: 1,
          'tokenUsage.promptTokens': data.tokenUsage?.promptTokens ?? 0,
          'tokenUsage.completionTokens': data.tokenUsage?.completionTokens ?? 0,
          'tokenUsage.totalTokens': data.tokenUsage?.totalTokens ?? 0,
        },
      }
    );

    return doc.toObject() as ChatMessageRecord;
  }

  public async getSessionMessages(
    sessionId: string,
    limit: number = 100
  ): Promise<ChatMessageRecord[]> {
    const docs = await ChatMessageModel.find({ sessionId })
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();
    return docs as ChatMessageRecord[];
  }

  public async recordUsage(data: Partial<ChatUsageRecord>): Promise<ChatUsageRecord> {
    const doc = await ChatUsageModel.create({
      sessionId: data.sessionId,
      provider: data.provider,
      model: data.model,
      promptTokens: data.promptTokens ?? 0,
      completionTokens: data.completionTokens ?? 0,
      totalTokens: data.totalTokens ?? 0,
      durationMs: data.durationMs ?? 0,
      status: data.status ?? 'completed',
      userId: data.userId ?? null,
      error: data.error ?? null,
    });
    return doc.toObject() as ChatUsageRecord;
  }

  public async recordHistory(data: Partial<ChatHistoryRecord>): Promise<ChatHistoryRecord> {
    const doc = await ChatHistoryModel.create({
      userId: data.userId ?? null,
      toolName: data.toolName ?? 'Global Document Chat Engine',
      sessionId: data.sessionId,
      source: data.source ?? 'text',
      provider: data.provider,
      model: data.model,
      question: data.question,
      answerCharCount: data.answerCharCount ?? 0,
      processingTimeMs: data.processingTimeMs ?? 0,
      tokenUsage: data.tokenUsage ?? { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      downloadUrl: data.downloadUrl ?? null,
      signedDownloadToken: data.signedDownloadToken ?? null,
      ipAddress: data.ipAddress ?? null,
      device: data.device ?? null,
      browser: data.browser ?? null,
    });
    return doc.toObject() as ChatHistoryRecord;
  }
}

export const chatRepository = new ChatRepository();
