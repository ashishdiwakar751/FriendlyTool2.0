import mongoose, { Schema, Model } from 'mongoose';
import { IActivityLog } from '../interfaces/activityLog.interface.js';

const activityLogSchema = new Schema<IActivityLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    action: {
      type: String,
      required: [true, 'Action is required'],
      trim: true,
    },
    ip: {
      type: String,
      required: [true, 'IP address is required'],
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
    status: {
      type: String,
      enum: ['success', 'failure', 'warning'],
      default: 'success',
    },
    details: {
      type: Schema.Types.Mixed,
      default: null,
    },
    requestId: {
      type: String,
      default: null,
      trim: true,
    },
    endpoint: {
      type: String,
      default: null,
      trim: true,
    },
    httpMethod: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', null],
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
activityLogSchema.index({ userId: 1, createdAt: -1 });
activityLogSchema.index({ action: 1 });
activityLogSchema.index({ status: 1 });
activityLogSchema.index({ requestId: 1 });

export const ActivityLog: Model<IActivityLog> =
  (mongoose.models.ActivityLog as Model<IActivityLog>) ||
  mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
