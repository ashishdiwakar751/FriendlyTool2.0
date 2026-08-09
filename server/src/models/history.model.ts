import mongoose, { Schema, Model } from 'mongoose';
import { IHistory } from '../interfaces/history.interface.js';

const historySchema = new Schema<IHistory>(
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
    fileId: {
      type: Schema.Types.ObjectId,
      ref: 'File',
      default: null,
      index: true,
    },
    toolName: {
      type: String,
      required: [true, 'Tool name is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['completed', 'failed', 'pending', 'processing'],
      default: 'pending',
    },
    processingTime: {
      type: Number,
      default: 0,
      min: [0, 'Processing time cannot be negative'],
    },
    downloadCount: {
      type: Number,
      default: 0,
      min: [0, 'Download count cannot be negative'],
    },
    ipAddress: {
      type: String,
      default: null,
      trim: true,
    },
    device: {
      type: String,
      default: null,
      trim: true,
    },
    browser: {
      type: String,
      default: null,
      trim: true,
    },
    country: {
      type: String,
      default: null,
      trim: true,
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

historySchema.index({ userId: 1, createdAt: -1 });
historySchema.index({ status: 1 });

export const History: Model<IHistory> =
  (mongoose.models.History as Model<IHistory>) ||
  mongoose.model<IHistory>('History', historySchema);
