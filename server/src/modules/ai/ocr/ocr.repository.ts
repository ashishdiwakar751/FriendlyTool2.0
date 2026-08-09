/**
 * Global OCR Pipeline - Repository
 * Database access ONLY. Contains NO business logic.
 * Stores OCR Jobs, OCR Usage, and OCR Processing History.
 * Phase 8.3 — OCR Pipeline
 */

import mongoose, { Model, Schema } from 'mongoose';
import { IFile } from '../../../interfaces/file.interface.js';
import { File } from '../../../models/file.model.js';
import { IOCRRepository } from './ocr.interface.js';
import {
  OCRJobRecord,
  OCRJobStatus,
  OCRProcessingHistoryRecord,
  OCRUsageRecord,
} from './ocr.types.js';

// --- Mongoose Schemas ---

const ocrJobSchema = new Schema<OCRJobRecord>(
  {
    jobId: { type: String, required: true, unique: true },
    userId: { type: String, default: null, index: true },
    source: { type: String, required: true, default: 'image' },
    provider: { type: String, required: true, default: 'tesseract' },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'retrying'],
      default: 'pending',
      index: true,
    },
    progress: { type: Number, required: true, default: 0 },
    totalItems: { type: Number, required: true, default: 1 },
    processedItems: { type: Number, required: true, default: 0 },
    confidenceScore: { type: Number, required: true, default: 0 },
    startedAt: { type: Date, required: true, default: Date.now },
    completedAt: { type: Date, default: null },
    error: { type: String, default: null },
    options: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, versionKey: false }
);

ocrJobSchema.index({ createdAt: -1 });

const ocrUsageSchema = new Schema<OCRUsageRecord>(
  {
    provider: { type: String, required: true, index: true },
    source: { type: String, required: true },
    pageCount: { type: Number, required: true, default: 0 },
    imageCount: { type: Number, required: true, default: 0 },
    durationMs: { type: Number, required: true, default: 0 },
    status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
    userId: { type: String, default: null, index: true },
    error: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

ocrUsageSchema.index({ createdAt: -1 });

const ocrProcessingHistorySchema = new Schema<OCRProcessingHistoryRecord>(
  {
    userId: { type: String, default: null, index: true },
    toolName: { type: String, required: true, default: 'Global OCR Pipeline' },
    source: { type: String, required: true },
    provider: { type: String, required: true },
    status: { type: String, enum: ['completed', 'failed', 'processing'], default: 'completed' },
    processingTimeMs: { type: Number, required: true, default: 0 },
    confidenceScore: { type: Number, required: true, default: 0 },
    outputSummary: { type: String, default: null },
    ipAddress: { type: String, default: null },
    device: { type: String, default: null },
    browser: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

ocrProcessingHistorySchema.index({ userId: 1, createdAt: -1 });

// --- Mongoose Models ---

const OCRJobModel: Model<OCRJobRecord> =
  (mongoose.models.OCRJob as Model<OCRJobRecord>) ||
  mongoose.model<OCRJobRecord>('OCRJob', ocrJobSchema);

const OCRUsageModel: Model<OCRUsageRecord> =
  (mongoose.models.OCRUsage as Model<OCRUsageRecord>) ||
  mongoose.model<OCRUsageRecord>('OCRUsage', ocrUsageSchema);

const OCRProcessingHistoryModel: Model<OCRProcessingHistoryRecord> =
  (mongoose.models.OCRProcessingHistory as Model<OCRProcessingHistoryRecord>) ||
  mongoose.model<OCRProcessingHistoryRecord>(
    'OCRProcessingHistory',
    ocrProcessingHistorySchema
  );

export class OCRRepository implements IOCRRepository {
  private static instance: OCRRepository;

  public static getInstance(): OCRRepository {
    if (!OCRRepository.instance) {
      OCRRepository.instance = new OCRRepository();
    }
    return OCRRepository.instance;
  }

  /**
   * Insert new OCR Job record into MongoDB
   */
  public async createJob(data: Partial<OCRJobRecord>): Promise<OCRJobRecord> {
    const doc = new OCRJobModel(data);
    const saved = await doc.save();
    return saved.toObject();
  }

  /**
   * Update existing OCR Job status and metrics
   */
  public async updateJobStatus(
    jobId: string,
    status: OCRJobStatus,
    updates?: Partial<OCRJobRecord>
  ): Promise<OCRJobRecord | null> {
    const updated = await OCRJobModel.findOneAndUpdate(
      { jobId },
      { $set: { status, ...updates } },
      { new: true }
    ).lean();
    return updated as OCRJobRecord | null;
  }

  /**
   * Retrieve OCR Job by jobId
   */
  public async getJobById(jobId: string): Promise<OCRJobRecord | null> {
    const job = await OCRJobModel.findOne({ jobId }).lean();
    return job as OCRJobRecord | null;
  }

  /**
   * Insert new OCR Usage record into MongoDB
   */
  public async createUsageRecord(
    data: Partial<OCRUsageRecord>
  ): Promise<OCRUsageRecord> {
    const doc = new OCRUsageModel(data);
    const saved = await doc.save();
    return saved.toObject();
  }

  /**
   * Insert new OCR Processing History record into MongoDB
   */
  public async createProcessingHistory(
    data: Partial<OCRProcessingHistoryRecord>
  ): Promise<OCRProcessingHistoryRecord> {
    const doc = new OCRProcessingHistoryModel(data);
    const saved = await doc.save();
    return saved.toObject();
  }

  /**
   * Insert new Output File document into MongoDB using existing File model
   */
  public async createOutputFile(data: Partial<IFile>): Promise<IFile> {
    const fileDoc = new File(data);
    return fileDoc.save();
  }
}

export const ocrRepository = OCRRepository.getInstance();
