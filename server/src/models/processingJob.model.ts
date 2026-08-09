import mongoose, { Schema, Model } from 'mongoose';
import { IProcessingJob } from '../interfaces/processingJob.interface.js';

const processingJobSchema = new Schema<IProcessingJob>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
      index: true,
    },
    toolId: {
      type: Schema.Types.ObjectId,
      ref: 'Tool',
      required: false,
      default: null,
      index: true,
    },
    inputFileId: {
      type: Schema.Types.ObjectId,
      ref: 'File',
      default: null,
      index: true,
    },
    outputFileId: {
      type: Schema.Types.ObjectId,
      ref: 'File',
      default: null,
      index: true,
    },
    jobType: {
      type: String,
      required: [true, 'Job type is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed', 'cancelled'],
      default: 'queued',
    },
    progress: {
      type: Number,
      default: 0,
      min: [0, 'Progress cannot be negative'],
      max: [100, 'Progress cannot exceed 100%'],
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
    attempts: {
      type: Number,
      default: 0,
      min: [0, 'Attempts count cannot be negative'],
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: [1, 'Max attempts must be at least 1'],
    },
    errorMessage: {
      type: String,
      default: null,
      trim: true,
    },
    resultData: {
      type: Schema.Types.Mixed,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
processingJobSchema.index({ userId: 1, createdAt: -1 });
processingJobSchema.index({ status: 1, priority: -1 });
processingJobSchema.index({ jobType: 1 });

export const ProcessingJob: Model<IProcessingJob> =
  (mongoose.models.ProcessingJob as Model<IProcessingJob>) ||
  mongoose.model<IProcessingJob>('ProcessingJob', processingJobSchema);
