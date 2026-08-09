/**
 * Admin Feedback Management - Repository
 * Database queries ONLY. No business logic.
 * Reads/writes data from Feedback, User, History, ActivityLog, Tool collections.
 * Phase 9.7 — Feedback Management
 */

import { Types } from 'mongoose';
import { ActivityLog, Feedback, History, Tool, User } from '../../../models/index.js';
import type { IFeedbackRepository } from './feedback.interface.js';
import type {
  FeedbackAdminReply,
  FeedbackCategory,
  FeedbackInternalNote,
  FeedbackItem,
  FeedbackPriority,
  FeedbackQueryFilter,
  FeedbackStatus,
  FeedbackToolInfo,
  FeedbackUserInfo,
} from './feedback.types.js';

export class FeedbackRepository implements IFeedbackRepository {
  /**
   * Helper to map raw document or populated lean result to FeedbackItem
   */
  private mapToFeedbackItem(doc: any): FeedbackItem {
    const rawId = doc._id ? doc._id.toString() : String(doc.id || '');
    const userId = doc.userId?._id
      ? doc.userId._id.toString()
      : doc.userId
      ? doc.userId.toString()
      : doc.user?._id
      ? doc.user._id.toString()
      : '';

    let user: FeedbackUserInfo | null = null;
    if (doc.userId && typeof doc.userId === 'object' && doc.userId.email) {
      user = {
        id: doc.userId._id ? doc.userId._id.toString() : String(doc.userId.id || ''),
        name: doc.userId.name || doc.userId.fullName || 'User',
        email: doc.userId.email,
        role: doc.userId.role || 'user',
      };
    } else if (doc.user && typeof doc.user === 'object') {
      user = {
        id: doc.user._id ? doc.user._id.toString() : String(doc.user.id || ''),
        name: doc.user.name || doc.user.fullName || 'User',
        email: doc.user.email,
        role: doc.user.role || 'user',
      };
    }

    let tool: FeedbackToolInfo | null = null;
    if (doc.toolId && typeof doc.toolId === 'object' && doc.toolId.name) {
      tool = {
        id: doc.toolId._id ? doc.toolId._id.toString() : String(doc.toolId.id || ''),
        name: doc.toolId.name,
        category: doc.toolId.category,
      };
    } else if (doc.tool && typeof doc.tool === 'object') {
      tool = {
        id: doc.tool._id ? doc.tool._id.toString() : String(doc.tool.id || ''),
        name: doc.tool.name,
        category: doc.tool.category,
      };
    }

    const toolIdStr = doc.toolId?._id
      ? doc.toolId._id.toString()
      : typeof doc.toolId === 'string'
      ? doc.toolId
      : doc.toolId
      ? doc.toolId.toString()
      : null;

    // Normalization of status
    let status: FeedbackStatus = 'pending';
    if (doc.status) {
      const s = String(doc.status).toLowerCase();
      if (s === 'in_progress' || s === 'in-progress' || s === 'inprogress') status = 'in_progress';
      else if (s === 'reviewed') status = 'reviewed';
      else if (s === 'resolved') status = 'resolved';
      else if (s === 'rejected') status = 'rejected';
      else if (s === 'archived') status = 'archived';
      else status = 'pending';
    }

    // Normalization of priority
    let priority: FeedbackPriority = 'medium';
    if (doc.priority) {
      const p = String(doc.priority).toLowerCase();
      if (p === 'low' || p === 'medium' || p === 'high' || p === 'critical') {
        priority = p as FeedbackPriority;
      }
    }

    // Normalization of category
    let category: FeedbackCategory = 'general';
    if (doc.category) {
      const c = String(doc.category).toLowerCase();
      if (
        c === 'bug' ||
        c === 'feature_request' ||
        c === 'usability' ||
        c === 'performance' ||
        c === 'tool_issue' ||
        c === 'billing' ||
        c === 'other'
      ) {
        category = c as FeedbackCategory;
      }
    }

    // Admin replies & notes
    const adminReplies: FeedbackAdminReply[] = Array.isArray(doc.adminReplies)
      ? doc.adminReplies.map((r: any) => ({
          id: r.id || (r._id ? r._id.toString() : new Types.ObjectId().toString()),
          adminId: r.adminId ? r.adminId.toString() : '',
          adminName: r.adminName || 'Admin',
          message: r.message || '',
          createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
        }))
      : [];

    const internalNotes: FeedbackInternalNote[] = Array.isArray(doc.internalNotes)
      ? doc.internalNotes.map((n: any) => ({
          id: n.id || (n._id ? n._id.toString() : new Types.ObjectId().toString()),
          adminId: n.adminId ? n.adminId.toString() : '',
          adminName: n.adminName || 'Admin',
          note: n.note || '',
          createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
        }))
      : [];

    return {
      id: rawId,
      userId,
      user,
      toolId: toolIdStr,
      tool,
      rating: typeof doc.rating === 'number' ? doc.rating : 5,
      message: doc.message || '',
      category,
      status,
      priority,
      sentiment: doc.sentiment || undefined,
      adminReplies,
      internalNotes,
      isDeleted: Boolean(doc.isDeleted),
      deletedAt: doc.deletedAt ? new Date(doc.deletedAt) : null,
      createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
      updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
    };
  }

  /**
   * Helper to build Mongoose query condition from filter
   */
  private buildQueryCondition(filter: FeedbackQueryFilter): Record<string, any> {
    const query: Record<string, any> = {
      isDeleted: { $ne: true },
    };

    if (filter.status) {
      query.status = filter.status;
    }

    if (filter.priority) {
      query.priority = filter.priority;
    }

    if (filter.category) {
      query.category = filter.category;
    }

    if (filter.rating) {
      query.rating = Number(filter.rating);
    } else if (filter.minRating !== undefined || filter.maxRating !== undefined) {
      query.rating = {};
      if (filter.minRating !== undefined) query.rating.$gte = Number(filter.minRating);
      if (filter.maxRating !== undefined) query.rating.$lte = Number(filter.maxRating);
    }

    if (filter.toolId) {
      if (Types.ObjectId.isValid(filter.toolId)) {
        query.toolId = new Types.ObjectId(filter.toolId);
      } else {
        query.toolId = filter.toolId;
      }
    }

    if (filter.userId) {
      if (Types.ObjectId.isValid(filter.userId)) {
        query.userId = new Types.ObjectId(filter.userId);
      } else {
        query.userId = filter.userId;
      }
    }

    if (filter.startDate || filter.endDate) {
      query.createdAt = {};
      if (filter.startDate) query.createdAt.$gte = new Date(filter.startDate);
      if (filter.endDate) query.createdAt.$lte = new Date(filter.endDate);
    }

    if (filter.search) {
      const searchRegex = new RegExp(filter.search, 'i');
      query.$or = [{ message: searchRegex }, { category: searchRegex }];
    }

    if (filter.hasReplies) {
      query['adminReplies.0'] = { $exists: true };
    }

    if (filter.hasNotes) {
      query['internalNotes.0'] = { $exists: true };
    }

    return query;
  }

  /**
   * Find feedback items with filtering, sorting, pagination
   */
  public async findFeedback(
    filter: FeedbackQueryFilter
  ): Promise<{ items: FeedbackItem[]; total: number }> {
    const query = this.buildQueryCondition(filter);
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    const sortField = filter.sortBy || 'createdAt';
    const sortOrder = filter.sortOrder === 'asc' ? 1 : -1;
    const sortOptions: Record<string, 1 | -1> = { [sortField]: sortOrder };

    const total = await Feedback.countDocuments(query);

    const docs = await Feedback.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .populate({ path: 'userId', select: 'name email role fullName' })
      .lean();

    // Secondary tool lookup if toolId exists
    const toolIds = docs
      .map((d: any) => (d.toolId ? (Types.ObjectId.isValid(d.toolId) ? d.toolId : null) : null))
      .filter(Boolean);

    let toolMap = new Map<string, any>();
    if (toolIds.length > 0) {
      try {
        const tools = await Tool.find({ _id: { $in: toolIds } })
          .select('name category')
          .lean();
        tools.forEach((t: any) => toolMap.set(t._id.toString(), t));
      } catch {
        // Fallback gracefully if Tool collection is missing
      }
    }

    const items: FeedbackItem[] = docs.map((doc: any) => {
      if (doc.toolId && toolMap.has(doc.toolId.toString())) {
        doc.tool = toolMap.get(doc.toolId.toString());
      }
      return this.mapToFeedbackItem(doc);
    });

    return { items, total };
  }

  /**
   * Find detailed feedback by ID
   */
  public async findFeedbackById(id: string): Promise<FeedbackItem | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    const doc: any = await Feedback.findById(id)
      .populate({ path: 'userId', select: 'name email role fullName' })
      .lean();

    if (!doc || doc.isDeleted) {
      return null;
    }

    if (doc.toolId && Types.ObjectId.isValid(doc.toolId)) {
      try {
        const toolDoc = await Tool.findById(doc.toolId).select('name category').lean();
        if (toolDoc) doc.tool = toolDoc;
      } catch {
        // Fallback
      }
    }

    return this.mapToFeedbackItem(doc);
  }

  /**
   * Update feedback status
   */
  public async updateStatus(
    id: string,
    status: FeedbackStatus,
    updatedByAdminId?: string
  ): Promise<FeedbackItem | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const updated = await Feedback.findByIdAndUpdate(
      id,
      { $set: { status, updatedAt: new Date() } },
      { new: true }
    )
      .populate({ path: 'userId', select: 'name email role fullName' })
      .lean();

    if (!updated) return null;

    if (updatedByAdminId && Types.ObjectId.isValid(updatedByAdminId)) {
      try {
        await ActivityLog.create({
          userId: new Types.ObjectId(updatedByAdminId),
          action: 'FEEDBACK_STATUS_UPDATE',
          details: { feedbackId: id, newStatus: status },
          createdAt: new Date(),
        });
      } catch {
        // Logging non-blocking
      }
    }

    return this.mapToFeedbackItem(updated);
  }

  /**
   * Update feedback priority
   */
  public async updatePriority(
    id: string,
    priority: FeedbackPriority,
    updatedByAdminId?: string
  ): Promise<FeedbackItem | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const updated = await Feedback.findByIdAndUpdate(
      id,
      { $set: { priority, updatedAt: new Date() } },
      { new: true }
    )
      .populate({ path: 'userId', select: 'name email role fullName' })
      .lean();

    if (!updated) return null;

    if (updatedByAdminId && Types.ObjectId.isValid(updatedByAdminId)) {
      try {
        await ActivityLog.create({
          userId: new Types.ObjectId(updatedByAdminId),
          action: 'FEEDBACK_PRIORITY_UPDATE',
          details: { feedbackId: id, newPriority: priority },
          createdAt: new Date(),
        });
      } catch {
        // Non-blocking
      }
    }

    return this.mapToFeedbackItem(updated);
  }

  /**
   * Add admin reply to feedback
   */
  public async addAdminReply(
    id: string,
    reply: { adminId: string; adminName?: string; message: string }
  ): Promise<FeedbackItem | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    let adminName = reply.adminName;
    if (!adminName && Types.ObjectId.isValid(reply.adminId)) {
      try {
        const adminUser = await User.findById(reply.adminId).select('name fullName email').lean();
        if (adminUser) {
          adminName = (adminUser as any).name || (adminUser as any).fullName || (adminUser as any).email;
        }
      } catch {
        adminName = 'Admin';
      }
    }

    const replyObj = {
      id: new Types.ObjectId().toString(),
      adminId: reply.adminId,
      adminName: adminName || 'Admin',
      message: reply.message,
      createdAt: new Date(),
    };

    const updated = await Feedback.findByIdAndUpdate(
      id,
      {
        $push: { adminReplies: replyObj },
        $set: { status: 'reviewed', updatedAt: new Date() },
      },
      { new: true }
    )
      .populate({ path: 'userId', select: 'name email role fullName' })
      .lean();

    if (!updated) return null;

    return this.mapToFeedbackItem(updated);
  }

  /**
   * Add internal note to feedback
   */
  public async addInternalNote(
    id: string,
    note: { adminId: string; adminName?: string; note: string }
  ): Promise<FeedbackItem | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    let adminName = note.adminName;
    if (!adminName && Types.ObjectId.isValid(note.adminId)) {
      try {
        const adminUser = await User.findById(note.adminId).select('name fullName email').lean();
        if (adminUser) {
          adminName = (adminUser as any).name || (adminUser as any).fullName || (adminUser as any).email;
        }
      } catch {
        adminName = 'Admin';
      }
    }

    const noteObj = {
      id: new Types.ObjectId().toString(),
      adminId: note.adminId,
      adminName: adminName || 'Admin',
      note: note.note,
      createdAt: new Date(),
    };

    const updated = await Feedback.findByIdAndUpdate(
      id,
      {
        $push: { internalNotes: noteObj },
        $set: { updatedAt: new Date() },
      },
      { new: true }
    )
      .populate({ path: 'userId', select: 'name email role fullName' })
      .lean();

    if (!updated) return null;

    return this.mapToFeedbackItem(updated);
  }

  /**
   * Raw statistics aggregator across Feedback collection
   */
  public async getRawStats(filter?: Partial<FeedbackQueryFilter>): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
    byCategory: Record<string, number>;
    byRating: Record<number, number>;
    averageRating: number;
  }> {
    const matchQuery: Record<string, any> = { isDeleted: { $ne: true } };
    if (filter?.startDate || filter?.endDate) {
      matchQuery.createdAt = {};
      if (filter.startDate) matchQuery.createdAt.$gte = new Date(filter.startDate);
      if (filter.endDate) matchQuery.createdAt.$lte = new Date(filter.endDate);
    }

    const docs = await Feedback.find(matchQuery).select('status priority category rating').lean();

    const total = docs.length;
    const byStatus: Record<string, number> = {
      pending: 0,
      in_progress: 0,
      reviewed: 0,
      resolved: 0,
      rejected: 0,
      archived: 0,
    };
    const byPriority: Record<string, number> = { low: 0, medium: 0, high: 0, critical: 0 };
    const byCategory: Record<string, number> = {};
    const byRating: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    let totalRatingSum = 0;

    for (const doc of docs as any[]) {
      const st = String(doc.status || 'pending').toLowerCase();
      byStatus[st] = (byStatus[st] || 0) + 1;

      const pr = String(doc.priority || 'medium').toLowerCase();
      byPriority[pr] = (byPriority[pr] || 0) + 1;

      const cat = String(doc.category || 'general').toLowerCase();
      byCategory[cat] = (byCategory[cat] || 0) + 1;

      const rt = Math.min(5, Math.max(1, Math.round(doc.rating || 5)));
      byRating[rt] = (byRating[rt] || 0) + 1;
      totalRatingSum += doc.rating || 5;
    }

    const averageRating = total > 0 ? parseFloat((totalRatingSum / total).toFixed(2)) : 0;

    return { total, byStatus, byPriority, byCategory, byRating, averageRating };
  }

  /**
   * Tool-wise feedback aggregator
   */
  public async getToolFeedbackStats(): Promise<
    Array<{
      toolId: string;
      total: number;
      avgRating: number;
      positiveCount: number;
      negativeCount: number;
      ratingBreakdown: Record<number, number>;
    }>
  > {
    const docs = await Feedback.find({ isDeleted: { $ne: true }, toolId: { $ne: null } })
      .select('toolId rating')
      .lean();

    const groupMap = new Map<string, { ratings: number[] }>();

    for (const doc of docs as any[]) {
      if (!doc.toolId) continue;
      const tid = doc.toolId.toString();
      if (!groupMap.has(tid)) {
        groupMap.set(tid, { ratings: [] });
      }
      groupMap.get(tid)!.ratings.push(doc.rating || 5);
    }

    const results: Array<{
      toolId: string;
      total: number;
      avgRating: number;
      positiveCount: number;
      negativeCount: number;
      ratingBreakdown: Record<number, number>;
    }> = [];

    for (const [toolId, data] of groupMap.entries()) {
      const total = data.ratings.length;
      const sum = data.ratings.reduce((acc, r) => acc + r, 0);
      const avgRating = total > 0 ? parseFloat((sum / total).toFixed(2)) : 0;

      let positiveCount = 0;
      let negativeCount = 0;
      const ratingBreakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

      for (const r of data.ratings) {
        const rounded = Math.min(5, Math.max(1, Math.round(r)));
        ratingBreakdown[rounded] = (ratingBreakdown[rounded] || 0) + 1;
        if (r >= 4) positiveCount++;
        if (r <= 2) negativeCount++;
      }

      results.push({
        toolId,
        total,
        avgRating,
        positiveCount,
        negativeCount,
        ratingBreakdown,
      });
    }

    return results;
  }

  /**
   * User-wise feedback aggregator
   */
  public async getUserFeedbackStats(): Promise<
    Array<{
      userId: string;
      total: number;
      avgRating: number;
      lastSubmittedAt: Date;
    }>
  > {
    const docs = await Feedback.find({ isDeleted: { $ne: true } })
      .select('userId rating createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const groupMap = new Map<string, { ratings: number[]; lastSubmittedAt: Date }>();

    for (const doc of docs as any[]) {
      if (!doc.userId) continue;
      const uid = doc.userId.toString();
      if (!groupMap.has(uid)) {
        groupMap.set(uid, { ratings: [], lastSubmittedAt: doc.createdAt || new Date() });
      }
      groupMap.get(uid)!.ratings.push(doc.rating || 5);
    }

    const results: Array<{
      userId: string;
      total: number;
      avgRating: number;
      lastSubmittedAt: Date;
    }> = [];

    for (const [userId, data] of groupMap.entries()) {
      const total = data.ratings.length;
      const sum = data.ratings.reduce((acc, r) => acc + r, 0);
      const avgRating = total > 0 ? parseFloat((sum / total).toFixed(2)) : 0;

      results.push({
        userId,
        total,
        avgRating,
        lastSubmittedAt: data.lastSubmittedAt,
      });
    }

    return results;
  }
}

export const defaultFeedbackRepository = new FeedbackRepository();
