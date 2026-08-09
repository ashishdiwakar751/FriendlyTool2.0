import mongoose, { Schema, Model } from 'mongoose';
import { ISettings } from '../interfaces/settings.interface.js';

const settingsSchema = new Schema<ISettings>(
  {
    siteName: {
      type: String,
      required: [true, 'Site name is required'],
      default: 'FriendlyTool',
      trim: true,
      maxlength: [100, 'Site name cannot exceed 100 characters'],
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maxUploadSize: {
      type: Number,
      required: [true, 'Max upload size is required'],
      default: 10485760, // 10MB default
      min: [1024, 'Max upload size must be at least 1KB (1024 bytes)'],
    },
    defaultLanguage: {
      type: String,
      default: 'en',
      trim: true,
    },
    defaultTheme: {
      type: String,
      default: 'system',
      trim: true,
    },
    allowedFileTypes: {
      type: [String],
      default: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain'],
    },
    maintenanceMessage: {
      type: String,
      default: 'System under scheduled maintenance. Please check back soon.',
      trim: true,
    },
    contactEmail: {
      type: String,
      default: 'contact@friendlytool.com',
      trim: true,
      lowercase: true,
    },
    supportEmail: {
      type: String,
      default: 'support@friendlytool.com',
      trim: true,
      lowercase: true,
    },
    defaultTimezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    maxDailyUploads: {
      type: Number,
      default: 100,
      min: [0, 'Max daily uploads cannot be negative'],
    },
    allowRegistration: {
      type: Boolean,
      default: true,
    },
    allowGoogleLogin: {
      type: Boolean,
      default: true,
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

export const Settings: Model<ISettings> =
  (mongoose.models.Settings as Model<ISettings>) ||
  mongoose.model<ISettings>('Settings', settingsSchema);
