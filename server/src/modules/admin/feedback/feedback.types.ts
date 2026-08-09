/**
 * Admin Feedback Management - Types
 * Type definitions, interfaces, enums, filters, and analytics structures
 * for Phase 9.7 — Feedback Management.
 */

export type FeedbackStatus = 'pending' | 'in_progress' | 'reviewed' | 'resolved' | 'rejected' | 'archived';

export type FeedbackPriority = 'low' | 'medium' | 'high' | 'critical';

export type FeedbackCategory =
  | 'general'
  | 'bug'
  | 'feature_request'
  | 'usability'
  | 'performance'
  | 'tool_issue'
  | 'billing'
  | 'other';

export type SentimentLabel = 'positive' | 'neutral' | 'negative';

export type FeedbackExportFormat = 'csv' | 'excel' | 'pdf' | 'json';

export interface FeedbackAdminReply {
  id: string;
  adminId: string;
  adminName?: string;
  message: string;
  createdAt: Date;
}

export interface FeedbackInternalNote {
  id: string;
  adminId: string;
  adminName?: string;
  note: string;
  createdAt: Date;
}

export interface SentimentAnalysisResult {
  score: number; // Score between -1.0 (very negative) and 1.0 (very positive)
  label: SentimentLabel;
  keywords: string[];
  confidence: number;
}

export interface FeedbackUserInfo {
  id: string;
  name?: string;
  email?: string;
  role?: string;
}

export interface FeedbackToolInfo {
  id: string;
  name?: string;
  category?: string;
}

export interface FeedbackItem {
  id: string;
  userId: string;
  user?: FeedbackUserInfo | null;
  toolId?: string | null;
  tool?: FeedbackToolInfo | null;
  rating: number; // 1 to 5
  message: string;
  category: FeedbackCategory;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  sentiment?: SentimentAnalysisResult;
  adminReplies: FeedbackAdminReply[];
  internalNotes: FeedbackInternalNote[];
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FeedbackQueryFilter {
  status?: FeedbackStatus;
  priority?: FeedbackPriority;
  category?: FeedbackCategory;
  rating?: number;
  minRating?: number;
  maxRating?: number;
  toolId?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  hasReplies?: boolean;
  hasNotes?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'rating' | 'priority' | 'status' | 'updatedAt' | 'category';
  sortOrder?: 'asc' | 'desc';
}

export interface RatingDistributionItem {
  rating: number;
  count: number;
  percentage: number;
}

export interface CategoryDistributionItem {
  category: FeedbackCategory;
  count: number;
  percentage: number;
}

export interface ToolFeedbackSummary {
  toolId: string;
  toolName: string;
  totalFeedback: number;
  averageRating: number;
  positiveCount: number;
  negativeCount: number;
  ratingBreakdown: Record<number, number>;
}

export interface UserFeedbackSummary {
  userId: string;
  userName: string;
  userEmail: string;
  totalFeedback: number;
  averageRating: number;
  lastSubmittedAt: Date;
}

export interface SentimentAnalyticsSummary {
  overallScore: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  distribution: Array<{ label: SentimentLabel; percentage: number }>;
}

export interface FeedbackStatistics {
  totalFeedback: number;
  pendingCount: number;
  inProgressCount: number;
  resolvedCount: number;
  rejectedCount: number;
  reviewedCount: number;
  averageRating: number;
  ratingsDistribution: RatingDistributionItem[];
  categoryDistribution: CategoryDistributionItem[];
  priorityDistribution: Record<FeedbackPriority, number>;
  toolFeedback: ToolFeedbackSummary[];
  topUsers: UserFeedbackSummary[];
  sentimentSummary: SentimentAnalyticsSummary;
}

export interface ExportFeedbackOptions {
  format: FeedbackExportFormat;
  filter?: FeedbackQueryFilter;
  download?: boolean;
}

export interface ExportFeedbackResult {
  format: FeedbackExportFormat;
  fileName: string;
  mimeType: string;
  content?: string;
  buffer?: Buffer;
  downloadUrl?: string;
  rowCount: number;
  generatedAt: Date;
}
