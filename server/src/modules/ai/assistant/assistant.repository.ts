/**
 * Global AI Assistant - Repository
 * Database access ONLY. Contains NO business logic.
 * Stores Assistant Sessions, Messages, Usage, and History.
 * Phase 8.7 — AI Assistant
 */

import mongoose, { Model, Schema } from 'mongoose';
import { IAssistantRepository } from './assistant.interface.js';
import {
  AssistantHistoryRecord,
  AssistantMessageRecord,
  AssistantSessionRecord,
  AssistantUsageRecord,
} from './assistant.types.js';

// --- Mongoose Schemas ---

const assistantMessageSchema = new Schema<AssistantMessageRecord>(
  {
    messageId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true, index: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    intent: { type: String, default: 'general_conversation' },
    referencedServices: { type: Schema.Types.Mixed, default: [] },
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

assistantMessageSchema.index({ sessionId: 1, createdAt: 1 });

const assistantSessionSchema = new Schema<AssistantSessionRecord>(
  {
    sessionId: { type: String, required: true, unique: true },
    userId: { type: String, default: null, index: true },
    title: { type: String, required: true, default: 'AI Assistant Session' },
    provider: { type: String, required: true, default: 'gemini' },
    model: { type: String, required: true, default: 'gemini-2.5-flash' },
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

assistantSessionSchema.index({ userId: 1, createdAt: -1 });

const assistantUsageSchema = new Schema<AssistantUsageRecord>(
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

assistantUsageSchema.index({ createdAt: -1 });

const assistantHistorySchema = new Schema<AssistantHistoryRecord>(
  {
    userId: { type: String, default: null, index: true },
    toolName: { type: String, required: true, default: 'Global AI Assistant' },
    sessionId: { type: String, required: true, index: true },
    intent: { type: String, required: true, default: 'general_conversation' },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    prompt: { type: String, required: true },
    responseCharCount: { type: Number, required: true, default: 0 },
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

assistantHistorySchema.index({ userId: 1, createdAt: -1 });

// --- Model Compilation ---

export const AssistantSessionModel: Model<AssistantSessionRecord> =
  mongoose.models.AssistantSession ||
  mongoose.model<AssistantSessionRecord>('AssistantSession', assistantSessionSchema);

export const AssistantMessageModel: Model<AssistantMessageRecord> =
  mongoose.models.AssistantMessage ||
  mongoose.model<AssistantMessageRecord>('AssistantMessage', assistantMessageSchema);

export const AssistantUsageModel: Model<AssistantUsageRecord> =
  mongoose.models.AssistantUsage ||
  mongoose.model<AssistantUsageRecord>('AssistantUsage', assistantUsageSchema);

export const AssistantHistoryModel: Model<AssistantHistoryRecord> =
  mongoose.models.AssistantHistory ||
  mongoose.model<AssistantHistoryRecord>('AssistantHistory', assistantHistorySchema);

// --- Repository Implementation ---

export class AssistantRepository implements IAssistantRepository {
  public async createSession(
    data: Partial<AssistantSessionRecord>
  ): Promise<AssistantSessionRecord> {
    const doc = await AssistantSessionModel.create(data);
    return doc.toObject();
  }

  public async getSession(sessionId: string): Promise<AssistantSessionRecord | null> {
    const doc = await AssistantSessionModel.findOne({ sessionId }).lean();
    return doc ? (doc as AssistantSessionRecord) : null;
  }

  public async listSessions(
    userId?: string,
    limit = 50,
    offset = 0
  ): Promise<AssistantSessionRecord[]> {
    const query = userId ? { userId } : {};
    const docs = await AssistantSessionModel.find(query)
      .sort({ updatedAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean();
    return docs as AssistantSessionRecord[];
  }

  public async deleteSession(sessionId: string): Promise<boolean> {
    const sessionRes = await AssistantSessionModel.deleteOne({ sessionId });
    await AssistantMessageModel.deleteMany({ sessionId });
    await AssistantUsageModel.deleteMany({ sessionId });
    return sessionRes.deletedCount > 0;
  }

  public async addMessage(
    data: Partial<AssistantMessageRecord>
  ): Promise<AssistantMessageRecord> {
    const doc = await AssistantMessageModel.create(data);
    await AssistantSessionModel.updateOne(
      { sessionId: data.sessionId },
      {
        $inc: {
          totalMessages: 1,
          'tokenUsage.promptTokens': data.tokenUsage?.promptTokens || 0,
          'tokenUsage.completionTokens': data.tokenUsage?.completionTokens || 0,
          'tokenUsage.totalTokens': data.tokenUsage?.totalTokens || 0,
        },
        $set: { updatedAt: new Date() },
      }
    );
    return doc.toObject();
  }

  public async getMessages(
    sessionId: string,
    limit = 50
  ): Promise<AssistantMessageRecord[]> {
    const docs = await AssistantMessageModel.find({ sessionId })
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();
    return docs as AssistantMessageRecord[];
  }

  public async recordUsage(
    data: Partial<AssistantUsageRecord>
  ): Promise<AssistantUsageRecord> {
    const doc = await AssistantUsageModel.create(data);
    return doc.toObject();
  }

  public async recordHistory(
    data: Partial<AssistantHistoryRecord>
  ): Promise<AssistantHistoryRecord> {
    const doc = await AssistantHistoryModel.create(data);
    return doc.toObject();
  }
}

export const assistantRepository = new AssistantRepository();
