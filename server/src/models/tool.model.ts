import mongoose, { Schema, Model } from 'mongoose';
import { ITool } from '../interfaces/tool.interface.js';

const toolSchema = new Schema<ITool>(
  {
    toolName: {
      type: String,
      required: [true, 'Tool name is required'],
      trim: true,
      minlength: [2, 'Tool name must be at least 2 characters long'],
      maxlength: [100, 'Tool name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be URL safe (lowercase alphanumeric with hyphens)'],
    },
    category: {
      type: String,
      enum: ['pdf', 'image', 'converter', 'developer', 'generator', 'utility', 'other'],
      required: [true, 'Category is required'],
    },
    icon: {
      type: String,
      required: [true, 'Icon reference is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Tool description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: ['active', 'maintenance', 'deprecated', 'disabled'],
      default: 'active',
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    usageCount: {
      type: Number,
      default: 0,
      min: [0, 'Usage count cannot be negative'],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    comingSoon: {
      type: Boolean,
      default: false,
    },
    estimatedProcessingTime: {
      type: Number,
      default: 0,
      min: [0, 'Estimated processing time cannot be negative'],
    },
    supportedFormats: {
      type: [String],
      default: [],
    },
    maxFileSize: {
      type: Number,
      default: 10485760, // 10MB default
      min: [0, 'Max file size cannot be negative'],
    },
    iconColor: {
      type: String,
      default: '#000000',
      trim: true,
    },
    seoTitle: {
      type: String,
      default: null,
      trim: true,
    },
    seoDescription: {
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

toolSchema.index({ category: 1 });
toolSchema.index({ status: 1 });
toolSchema.index({ isPremium: 1 });
toolSchema.index({ featured: 1 });

export const Tool: Model<ITool> =
  (mongoose.models.Tool as Model<ITool>) || mongoose.model<ITool>('Tool', toolSchema);
