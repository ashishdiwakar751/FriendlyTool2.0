/**
 * Google Gemini AI Integration Module - Repository
 * Database operations ONLY. Contains NO business logic.
 * Stores AI Usage Logs, Prompt History, and Processing History.
 * Phase 8.2 - Gemini Integration
 */

import mongoose, { Model, Schema } from 'mongoose';
import { IGeminiRepository } from './gemini.interface.js';
import {
  GeminiProcessingHistoryRecord,
  GeminiPromptHistoryRecord,
  GeminiUsageLogRecord,
} from './gemini.types.js';

// --- Mongoose Schemas ---

const geminiUsageLogSchema = new Schema<GeminiUsageLogRecord>(
  {
    provider: { type: String, required: true, default: 'gemini' },
    model: { type: String, required: true },
    promptTokens: { type: Number, required: true, default: 0 },
    completionTokens: { type: Number, required: true, default: 0 },
    totalTokens: { type: Number, required: true, default: 0 },
    durationMs: { type: Number, required: true, default: 0 },
    status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
    userId: { type: String, default: null, index: true },
    conversationId: { type: String, default: null, index: true },
    error: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

geminiUsageLogSchema.index({ createdAt: -1 });
geminiUsageLogSchema.index({ provider: 1, model: 1 });

const geminiPromptHistorySchema = new Schema<GeminiPromptHistoryRecord>(
  {
    conversationId: { type: String, required: true, index: true },
    role: { type: String, required: true },
    content: { type: String, required: true },
    toolCalls: { type: Schema.Types.Mixed, default: null },
    metadata: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, versionKey: false }
);

geminiPromptHistorySchema.index({ conversationId: 1, createdAt: 1 });

const geminiProcessingHistorySchema = new Schema<GeminiProcessingHistoryRecord>(
  {
    userId: { type: String, default: null, index: true },
    toolName: { type: String, required: true, default: 'Google Gemini AI Integration' },
    status: { type: String, enum: ['completed', 'failed', 'processing'], default: 'completed' },
    processingTimeMs: { type: Number, required: true, default: 0 },
    conversationId: { type: String, default: null, index: true },
    inputSummary: { type: String, default: null },
    outputSummary: { type: String, default: null },
    ipAddress: { type: String, default: null },
    device: { type: String, default: null },
    browser: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

geminiProcessingHistorySchema.index({ userId: 1, createdAt: -1 });

// --- Mongoose Models ---

const GeminiUsageLogModel: Model<GeminiUsageLogRecord> =
  (mongoose.models.GeminiUsageLog as Model<GeminiUsageLogRecord>) ||
  mongoose.model<GeminiUsageLogRecord>('GeminiUsageLog', geminiUsageLogSchema);

const GeminiPromptHistoryModel: Model<GeminiPromptHistoryRecord> =
  (mongoose.models.GeminiPromptHistory as Model<GeminiPromptHistoryRecord>) ||
  mongoose.model<GeminiPromptHistoryRecord>('GeminiPromptHistory', geminiPromptHistorySchema);

const GeminiProcessingHistoryModel: Model<GeminiProcessingHistoryRecord> =
  (mongoose.models.GeminiProcessingHistory as Model<GeminiProcessingHistoryRecord>) ||
  mongoose.model<GeminiProcessingHistoryRecord>(
    'GeminiProcessingHistory',
    geminiProcessingHistorySchema
  );

export class GeminiRepository implements IGeminiRepository {
  private static instance: GeminiRepository;

  public static getInstance(): GeminiRepository {
    if (!GeminiRepository.instance) {
      GeminiRepository.instance = new GeminiRepository();
    }
    return GeminiRepository.instance;
  }

  /**
   * Insert new AI Usage Log record into database
   */
  public async createUsageLog(
    data: Partial<GeminiUsageLogRecord>
  ): Promise<GeminiUsageLogRecord> {
    const doc = new GeminiUsageLogModel(data);
    const saved = await doc.save();
    return saved.toObject();
  }

  /**
   * Insert new Prompt History record into database
   */
  public async createPromptHistory(
    data: Partial<GeminiPromptHistoryRecord>
  ): Promise<GeminiPromptHistoryRecord> {
    const doc = new GeminiPromptHistoryModel(data);
    const saved = await doc.save();
    return saved.toObject();
  }

  /**
   * Insert new Processing History record into database
   */
  public async createProcessingHistory(
    data: Partial<GeminiProcessingHistoryRecord>
  ): Promise<GeminiProcessingHistoryRecord> {
    const doc = new GeminiProcessingHistoryModel(data);
    const saved = await doc.save();
    return saved.toObject();
  }

  /**
   * Retrieve conversation prompt history by conversationId
   */
  public async getConversationHistory(
    conversationId: string
  ): Promise<GeminiPromptHistoryRecord[]> {
    const records = await GeminiPromptHistoryModel.find({ conversationId })
      .sort({ createdAt: 1 })
      .lean();
    return records as GeminiPromptHistoryRecord[];
  }
}

export const geminiRepository = GeminiRepository.getInstance();
