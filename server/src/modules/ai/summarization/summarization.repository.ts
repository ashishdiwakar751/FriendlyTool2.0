/**
 * Global Summarization Engine - Repository
 * Database access ONLY. Contains NO business logic.
 * Stores Summarization Jobs, Usage, and Processing History.
 * Phase 8.5 — Summarization Engine
 */

import mongoose, { Model, Schema } from 'mongoose';
import { ISummarizationRepository } from './summarization.interface.js';
import {
  SummarizationJobRecord,
  SummarizationJobStatus,
  SummarizationProcessingHistoryRecord,
  SummarizationUsageRecord,
} from './summarization.types.js';

// --- Mongoose Schemas ---

const summarizationJobSchema = new Schema<SummarizationJobRecord>(
  {
    jobId: { type: String, required: true, unique: true },
    userId: { type: String, default: null, index: true },
    source: { type: String, required: true, default: 'text' },
    provider: { type: String, required: true, default: 'gemini' },
    model: { type: String, required: true, default: 'gemini-2.5-flash' },
    summaryType: { type: String, required: true, default: 'medium' },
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

summarizationJobSchema.index({ createdAt: -1 });

const summarizationUsageSchema = new Schema<SummarizationUsageRecord>(
  {
    provider: { type: String, required: true, index: true },
    model: { type: String, required: true },
    summaryType: { type: String, required: true },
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

summarizationUsageSchema.index({ createdAt: -1 });

const summarizationProcessingHistorySchema = new Schema<SummarizationProcessingHistoryRecord>(
  {
    userId: { type: String, default: null, index: true },
    toolName: { type: String, required: true, default: 'Global Summarization Engine' },
    source: { type: String, required: true, default: 'text' },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    summaryType: { type: String, required: true },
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

summarizationProcessingHistorySchema.index({ userId: 1, createdAt: -1 });

// --- Mongoose Models ---

const SummarizationJobModel: Model<SummarizationJobRecord> =
  (mongoose.models.SummarizationJob as Model<SummarizationJobRecord>) ||
  mongoose.model<SummarizationJobRecord>('SummarizationJob', summarizationJobSchema);

const SummarizationUsageModel: Model<SummarizationUsageRecord> =
  (mongoose.models.SummarizationUsage as Model<SummarizationUsageRecord>) ||
  mongoose.model<SummarizationUsageRecord>('SummarizationUsage', summarizationUsageSchema);

const SummarizationProcessingHistoryModel: Model<SummarizationProcessingHistoryRecord> =
  (mongoose.models.SummarizationProcessingHistory as Model<SummarizationProcessingHistoryRecord>) ||
  mongoose.model<SummarizationProcessingHistoryRecord>(
    'SummarizationProcessingHistory',
    summarizationProcessingHistorySchema
  );

export class SummarizationRepository implements ISummarizationRepository {
  private static instance: SummarizationRepository;

  public static getInstance(): SummarizationRepository {
    if (!SummarizationRepository.instance) {
      SummarizationRepository.instance = new SummarizationRepository();
    }
    return SummarizationRepository.instance;
  }

  public async createJob(data: Partial<SummarizationJobRecord>): Promise<SummarizationJobRecord> {
    const job = new SummarizationJobModel(data);
    return await job.save();
  }

  public async updateJobStatus(
    jobId: string,
    status: SummarizationJobStatus,
    updates?: Partial<SummarizationJobRecord>
  ): Promise<SummarizationJobRecord | null> {
    const updated = await SummarizationJobModel.findOneAndUpdate(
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
    data: Partial<SummarizationUsageRecord>
  ): Promise<SummarizationUsageRecord> {
    const usage = new SummarizationUsageModel(data);
    return await usage.save();
  }

  public async createHistoryRecord(
    data: Partial<SummarizationProcessingHistoryRecord>
  ): Promise<SummarizationProcessingHistoryRecord> {
    const history = new SummarizationProcessingHistoryModel(data);
    return await history.save();
  }

  public async getJobById(jobId: string): Promise<SummarizationJobRecord | null> {
    return await SummarizationJobModel.findOne({ jobId }).lean();
  }
}

export const summarizationRepository = SummarizationRepository.getInstance();
