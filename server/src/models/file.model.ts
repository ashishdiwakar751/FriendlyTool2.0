import mongoose, { Schema, Model } from 'mongoose';
import { IFile } from '../interfaces/file.interface.js';

const fileSchema = new Schema<IFile>(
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
    originalName: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    storedName: {
      type: String,
      required: [true, 'Stored filename is required'],
      trim: true,
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
      trim: true,
    },
    size: {
      type: Number,
      required: [true, 'File size is required'],
      min: [0, 'File size cannot be negative'],
    },
    cloudinaryUrl: {
      type: String,
      default: null,
      trim: true,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloudinary', 's3', 'gcs'],
      default: 'local',
    },
    downloadUrl: {
      type: String,
      default: null,
      trim: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    fileHash: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      enum: ['uploading', 'processed', 'failed', 'deleted', 'expired'],
      default: 'uploading',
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
fileSchema.index({ userId: 1, createdAt: -1 });
fileSchema.index({ status: 1 });
fileSchema.index({ processingStatus: 1 });

export const File: Model<IFile> =
  (mongoose.models.File as Model<IFile>) || mongoose.model<IFile>('File', fileSchema);
