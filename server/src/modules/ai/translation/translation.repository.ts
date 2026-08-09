/**
 * Global Translation Engine - Repository
 * Database access ONLY. Contains NO business logic.
 * Stores Translation Jobs, Translation Usage, and Translation Processing History.
 * Phase 8.4 — Translation Engine
 */

import mongoose, { Model, Schema } from 'mongoose';
import { ITranslationRepository } from './translation.interface.js';
import {
  TranslationJobRecord,
  TranslationJobStatus,
  TranslationProcessingHistoryRecord,
  TranslationUsageRecord,
} from './translation.types.js';

// --- Mongoose Schemas ---

const translationJobSchema = new Schema<TranslationJobRecord>(
  {
    jobId: { type: String, required: true, unique: true },
    userId: { type: String, default: null, index: true },
    source: { type: String, required: true, default: 'text' },
    provider: { type: String, required: true, default: 'gemini' },
    model: { type: String, required: true, default: 'gemini-2.5-flash' },
    sourceLanguage: { type: String, required: true, default: 'auto' },
    targetLanguage: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'retrying'],
      default: 'pending',
      index: true,
    },
    progress: { type: Number, required: true, default: 0 },
    totalChunks: { type: Number, required: true, default: 1 },
    processedChunks: { type: Number, required: true, default: 0 },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    startedAt: { type: Date, required: true, default: Date.now },
    completedAt: { type: Date, default: null },
    error: { type: String, default: null },
    options: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, versionKey: false }
);

translationJobSchema.index({ createdAt: -1 });

const translationUsageSchema = new Schema<TranslationUsageRecord>(
  {
    provider: { type: String, required: true, index: true },
    model: { type: String, required: true },
    sourceLanguage: { type: String, required: true },
    targetLanguage: { type: String, required: true },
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

translationUsageSchema.index({ createdAt: -1 });

const translationProcessingHistorySchema = new Schema<TranslationProcessingHistoryRecord>(
  {
    userId: { type: String, default: null, index: true },
    toolName: { type: String, required: true, default: 'Global Translation Engine' },
    source: { type: String, required: true, default: 'text' },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    sourceLanguage: { type: String, required: true },
    targetLanguage: { type: String, required: true },
    inputCharCount: { type: Number, required: true, default: 0 },
    outputCharCount: { type: Number, required: true, default: 0 },
    processingTimeMs: { type: Number, required: true, default: 0 },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    outputSummary: { type: String, default: null },
    downloadUrl: { type: String, default: null },
    ipAddress: { type: String, default: null },
    device: { type: String, default: null },
    browser: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

translationProcessingHistorySchema.index({ userId: 1, createdAt: -1 });

// --- Mongoose Models ---

const TranslationJobModel: Model<TranslationJobRecord> =
  (mongoose.models.TranslationJob as Model<TranslationJobRecord>) ||
  mongoose.model<TranslationJobRecord>('TranslationJob', translationJobSchema);

const TranslationUsageModel: Model<TranslationUsageRecord> =
  (mongoose.models.TranslationUsage as Model<TranslationUsageRecord>) ||
  mongoose.model<TranslationUsageRecord>('TranslationUsage', translationUsageSchema);

const TranslationProcessingHistoryModel: Model<TranslationProcessingHistoryRecord> =
  (mongoose.models.TranslationProcessingHistory as Model<TranslationProcessingHistoryRecord>) ||
  mongoose.model<TranslationProcessingHistoryRecord>(
    'TranslationProcessingHistory',
    translationProcessingHistorySchema
  );

export class TranslationRepository implements ITranslationRepository {
  private static instance: TranslationRepository;

  public static getInstance(): TranslationRepository {
    if (!TranslationRepository.instance) {
      TranslationRepository.instance = new TranslationRepository();
    }
    return TranslationRepository.instance;
  }

  public async createJob(data: Partial<TranslationJobRecord>): Promise<TranslationJobRecord> {
    const job = new TranslationJobModel(data);
    return await job.save();
  }

  public async updateJobStatus(
    jobId: string,
    status: TranslationJobStatus,
    updates?: Partial<TranslationJobRecord>
  ): Promise<TranslationJobRecord | null> {
    const updated = await TranslationJobModel.findOneAndUpdate(
      { jobId },
      {
        $set: {
          status,
          ...updates,
          ...(status === 'completed' || status === 'failed' ? { completedAt: new Date() } : {}),
        },
      },
      { new: true }
    );
    return updated;
  }

  public async createUsageRecord(
    data: Partial<TranslationUsageRecord>
  ): Promise<TranslationUsageRecord> {
    const usage = new TranslationUsageModel(data);
    return await usage.save();
  }

  public async createHistoryRecord(
    data: Partial<TranslationProcessingHistoryRecord>
  ): Promise<TranslationProcessingHistoryRecord> {
    const history = new TranslationProcessingHistoryModel(data);
    return await history.save();
  }

  public async getJobById(jobId: string): Promise<TranslationJobRecord | null> {
    return await TranslationJobModel.findOne({ jobId }).lean();
  }
}

export const translationRepository = TranslationRepository.getInstance();
