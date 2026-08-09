import { Document } from 'mongoose';

export type ToolCategory =
  | 'pdf'
  | 'image'
  | 'converter'
  | 'developer'
  | 'generator'
  | 'utility'
  | 'other';

export type ToolStatus = 'active' | 'maintenance' | 'deprecated' | 'disabled';

export interface ITool extends Document {
  toolName: string;
  slug: string;
  category: ToolCategory;
  icon: string;
  description: string;
  status: ToolStatus;
  isPremium: boolean;
  usageCount: number;
  featured: boolean;
  comingSoon: boolean;
  estimatedProcessingTime: number;
  supportedFormats: string[];
  maxFileSize: number;
  iconColor: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
