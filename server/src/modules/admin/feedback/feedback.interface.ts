/**
 * Admin Feedback Management - Interfaces
 * Interface contracts for Repository, Service, and Controller.
 * Phase 9.7 — Feedback Management
 */

import type { Request, Response, NextFunction } from 'express';
import type { PaginationMeta } from '../admin.types.js';
import type {
  ExportFeedbackResult,
  FeedbackAdminReply,
  FeedbackExportFormat,
  FeedbackInternalNote,
  FeedbackItem,
  FeedbackPriority,
  FeedbackQueryFilter,
  FeedbackStatistics,
  FeedbackStatus,
} from './feedback.types.js';

export interface IFeedbackRepository {
  findFeedback(filter: FeedbackQueryFilter): Promise<{ items: FeedbackItem[]; total: number }>;
  findFeedbackById(id: string): Promise<FeedbackItem | null>;
  updateStatus(id: string, status: FeedbackStatus, updatedByAdminId?: string): Promise<FeedbackItem | null>;
  updatePriority(id: string, priority: FeedbackPriority, updatedByAdminId?: string): Promise<FeedbackItem | null>;
  addAdminReply(
    id: string,
    reply: { adminId: string; adminName?: string; message: string }
  ): Promise<FeedbackItem | null>;
  addInternalNote(
    id: string,
    note: { adminId: string; adminName?: string; note: string }
  ): Promise<FeedbackItem | null>;
  getRawStats(filter?: Partial<FeedbackQueryFilter>): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
    byCategory: Record<string, number>;
    byRating: Record<number, number>;
    averageRating: number;
  }>;
  getToolFeedbackStats(): Promise<
    Array<{
      toolId: string;
      total: number;
      avgRating: number;
      positiveCount: number;
      negativeCount: number;
      ratingBreakdown: Record<number, number>;
    }>
  >;
  getUserFeedbackStats(): Promise<
    Array<{
      userId: string;
      total: number;
      avgRating: number;
      lastSubmittedAt: Date;
    }>
  >;
}

export interface IFeedbackService {
  getFeedback(filter: FeedbackQueryFilter): Promise<{ items: FeedbackItem[]; pagination: PaginationMeta }>;
  getFeedbackById(id: string): Promise<FeedbackItem>;
  updateFeedbackStatus(id: string, status: FeedbackStatus, adminId?: string): Promise<FeedbackItem>;
  updateFeedbackPriority(id: string, priority: FeedbackPriority, adminId?: string): Promise<FeedbackItem>;
  addReply(id: string, adminId: string, message: string, adminName?: string): Promise<FeedbackItem>;
  addNote(id: string, adminId: string, note: string, adminName?: string): Promise<FeedbackItem>;
  getStatistics(filter?: Partial<FeedbackQueryFilter>): Promise<FeedbackStatistics>;
  exportFeedback(format: FeedbackExportFormat, filter?: FeedbackQueryFilter): Promise<ExportFeedbackResult>;
}

export interface IFeedbackController {
  getFeedbackList(req: Request, res: Response, next: NextFunction): Promise<void>;
  getFeedbackDetails(req: Request, res: Response, next: NextFunction): Promise<void>;
  updateStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
  updatePriority(req: Request, res: Response, next: NextFunction): Promise<void>;
  addReply(req: Request, res: Response, next: NextFunction): Promise<void>;
  addNote(req: Request, res: Response, next: NextFunction): Promise<void>;
  getStatistics(req: Request, res: Response, next: NextFunction): Promise<void>;
  exportFeedback(req: Request, res: Response, next: NextFunction): Promise<void>;
}
