/**
 * Admin Feedback Management - Service
 * Business logic ONLY.
 * Aggregations, rating calculations, sentiment analysis heuristic, status/priority workflows,
 * admin reply & internal note handling, caching, and export generation.
 * Phase 9.7 — Feedback Management
 */

import { calculatePaginationMeta, buildExportResult } from '../admin.util.js';
import type { ExportColumn, PaginationMeta } from '../admin.types.js';
import { FeedbackRepository, defaultFeedbackRepository } from './feedback.repository.js';
import type { IFeedbackService } from './feedback.interface.js';
import type {
  CategoryDistributionItem,
  ExportFeedbackFormat,
  ExportFeedbackResult,
  FeedbackCategory,
  FeedbackItem,
  FeedbackPriority,
  FeedbackQueryFilter,
  FeedbackStatistics,
  FeedbackStatus,
  RatingDistributionItem,
  SentimentAnalysisResult,
  SentimentLabel,
  ToolFeedbackSummary,
  UserFeedbackSummary,
} from './feedback.types.js';
import { Tool, User } from '../../../models/index.js';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export class FeedbackService implements IFeedbackService {
  private readonly repository: FeedbackRepository;
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly cacheTTLMs = 5 * 60 * 1000; // 5 minutes cache

  constructor(repository: FeedbackRepository = defaultFeedbackRepository) {
    this.repository = repository;
  }

  /**
   * Helper: Clears statistics cache when data mutates
   */
  private invalidateCache(): void {
    this.cache.clear();
  }

  /**
   * Sentiment analysis heuristic engine for present & future AI sentiment extensions
   */
  public analyzeSentiment(message: string, rating: number): SentimentAnalysisResult {
    const text = (message || '').toLowerCase();
    const positiveWords = ['great', 'excellent', 'love', 'fast', 'awesome', 'good', 'super', 'helpful', 'best', 'perfect', 'thanks', 'easy'];
    const negativeWords = ['slow', 'bug', 'crash', 'fail', 'terrible', 'error', 'broken', 'issue', 'bad', 'worst', 'useless', 'difficult', 'cannot'];

    const foundPositive = positiveWords.filter((w) => text.includes(w));
    const foundNegative = negativeWords.filter((w) => text.includes(w));

    let wordScore = 0;
    if (foundPositive.length > 0 || foundNegative.length > 0) {
      wordScore = (foundPositive.length - foundNegative.length) / Math.max(1, foundPositive.length + foundNegative.length);
    }

    // Rating contribution normalized from 1..5 to -1..1
    const ratingScore = (rating - 3) / 2;

    // Weighted combined score: 60% rating, 40% text sentiment
    const score = parseFloat((ratingScore * 0.6 + wordScore * 0.4).toFixed(2));

    let label: SentimentLabel = 'neutral';
    if (score >= 0.25) label = 'positive';
    else if (score <= -0.25) label = 'negative';

    const keywords = Array.from(new Set([...foundPositive, ...foundNegative]));
    const confidence = parseFloat(Math.min(1.0, 0.5 + Math.abs(score) * 0.5).toFixed(2));

    return {
      score,
      label,
      keywords,
      confidence,
    };
  }

  /**
   * Attach sentiment analysis to feedback item if not present
   */
  private enrichItemWithSentiment(item: FeedbackItem): FeedbackItem {
    if (!item.sentiment) {
      item.sentiment = this.analyzeSentiment(item.message, item.rating);
    }
    return item;
  }

  /**
   * List feedback items with filtering, search, pagination, and sorting
   */
  public async getFeedback(
    filter: FeedbackQueryFilter
  ): Promise<{ items: FeedbackItem[]; pagination: PaginationMeta }> {
    const { items, total } = await this.repository.findFeedback(filter);
    const pagination = calculatePaginationMeta(total, filter.page, filter.limit);

    const enrichedItems = items.map((item) => this.enrichItemWithSentiment(item));

    return {
      items: enrichedItems,
      pagination,
    };
  }

  /**
   * Fetch single feedback detail by ID
   */
  public async getFeedbackById(id: string): Promise<FeedbackItem> {
    const item = await this.repository.findFeedbackById(id);
    if (!item) {
      throw new Error(`Feedback entry not found with ID: ${id}`);
    }
    return this.enrichItemWithSentiment(item);
  }

  /**
   * Status management workflow
   */
  public async updateFeedbackStatus(
    id: string,
    status: FeedbackStatus,
    adminId?: string
  ): Promise<FeedbackItem> {
    const validStatuses: FeedbackStatus[] = [
      'pending',
      'in_progress',
      'reviewed',
      'resolved',
      'rejected',
      'archived',
    ];

    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status '${status}'. Allowed statuses: ${validStatuses.join(', ')}`);
    }

    const updated = await this.repository.updateStatus(id, status, adminId);
    if (!updated) {
      throw new Error(`Feedback entry not found with ID: ${id}`);
    }

    this.invalidateCache();
    return this.enrichItemWithSentiment(updated);
  }

  /**
   * Priority management workflow
   */
  public async updateFeedbackPriority(
    id: string,
    priority: FeedbackPriority,
    adminId?: string
  ): Promise<FeedbackItem> {
    const validPriorities: FeedbackPriority[] = ['low', 'medium', 'high', 'critical'];

    if (!validPriorities.includes(priority)) {
      throw new Error(
        `Invalid priority '${priority}'. Allowed priorities: ${validPriorities.join(', ')}`
      );
    }

    const updated = await this.repository.updatePriority(id, priority, adminId);
    if (!updated) {
      throw new Error(`Feedback entry not found with ID: ${id}`);
    }

    this.invalidateCache();
    return this.enrichItemWithSentiment(updated);
  }

  /**
   * Add admin reply to feedback
   */
  public async addReply(
    id: string,
    adminId: string,
    message: string,
    adminName?: string
  ): Promise<FeedbackItem> {
    if (!message || message.trim().length === 0) {
      throw new Error('Reply message cannot be empty');
    }

    const updated = await this.repository.addAdminReply(id, {
      adminId,
      adminName,
      message: message.trim(),
    });

    if (!updated) {
      throw new Error(`Feedback entry not found with ID: ${id}`);
    }

    this.invalidateCache();
    return this.enrichItemWithSentiment(updated);
  }

  /**
   * Add internal note to feedback
   */
  public async addNote(
    id: string,
    adminId: string,
    note: string,
    adminName?: string
  ): Promise<FeedbackItem> {
    if (!note || note.trim().length === 0) {
      throw new Error('Internal note cannot be empty');
    }

    const updated = await this.repository.addInternalNote(id, {
      adminId,
      adminName,
      note: note.trim(),
    });

    if (!updated) {
      throw new Error(`Feedback entry not found with ID: ${id}`);
    }

    this.invalidateCache();
    return this.enrichItemWithSentiment(updated);
  }

  /**
   * Feedback statistics & rating analytics
   */
  public async getStatistics(filter?: Partial<FeedbackQueryFilter>): Promise<FeedbackStatistics> {
    const cacheKey = `stats_${JSON.stringify(filter || {})}`;
    const cached = this.cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.cacheTTLMs) {
      return cached.data as FeedbackStatistics;
    }

    const rawStats = await this.repository.getRawStats(filter);
    const toolStatsRaw = await this.repository.getToolFeedbackStats();
    const userStatsRaw = await this.repository.getUserFeedbackStats();

    // Map rating distributions
    const total = rawStats.total;
    const ratingsDistribution: RatingDistributionItem[] = [1, 2, 3, 4, 5].map((rt) => {
      const cnt = rawStats.byRating[rt] || 0;
      return {
        rating: rt,
        count: cnt,
        percentage: total > 0 ? parseFloat(((cnt / total) * 100).toFixed(1)) : 0,
      };
    });

    // Map category distributions
    const categoryKeys: FeedbackCategory[] = [
      'general',
      'bug',
      'feature_request',
      'usability',
      'performance',
      'tool_issue',
      'billing',
      'other',
    ];
    const categoryDistribution: CategoryDistributionItem[] = categoryKeys.map((cat) => {
      const cnt = rawStats.byCategory[cat] || 0;
      return {
        category: cat,
        count: cnt,
        percentage: total > 0 ? parseFloat(((cnt / total) * 100).toFixed(1)) : 0,
      };
    });

    // Priority distributions
    const priorityDistribution: Record<FeedbackPriority, number> = {
      low: rawStats.byPriority.low || 0,
      medium: rawStats.byPriority.medium || 0,
      high: rawStats.byPriority.high || 0,
      critical: rawStats.byPriority.critical || 0,
    };

    // Tool summaries with tool names populated
    const toolIds = toolStatsRaw.map((t) => t.toolId).filter((id) => id.length === 24);
    let toolNameMap = new Map<string, string>();
    if (toolIds.length > 0) {
      try {
        const tools = await Tool.find({ _id: { $in: toolIds } })
          .select('name')
          .lean();
        tools.forEach((t: any) => toolNameMap.set(t._id.toString(), t.name || 'Tool'));
      } catch {
        // Fallback
      }
    }

    const toolFeedback: ToolFeedbackSummary[] = toolStatsRaw.map((t) => ({
      toolId: t.toolId,
      toolName: toolNameMap.get(t.toolId) || `Tool ${t.toolId.slice(-4)}`,
      totalFeedback: t.total,
      averageRating: t.avgRating,
      positiveCount: t.positiveCount,
      negativeCount: t.negativeCount,
      ratingBreakdown: t.ratingBreakdown,
    }));

    // Top users feedback with user names populated
    const userIds = userStatsRaw.slice(0, 10).map((u) => u.userId).filter((id) => id.length === 24);
    let userMap = new Map<string, { name: string; email: string }>();
    if (userIds.length > 0) {
      try {
        const users = await User.find({ _id: { $in: userIds } })
          .select('name fullName email')
          .lean();
        users.forEach((u: any) =>
          userMap.set(u._id.toString(), {
            name: u.name || u.fullName || 'User',
            email: u.email || 'N/A',
          })
        );
      } catch {
        // Fallback
      }
    }

    const topUsers: UserFeedbackSummary[] = userStatsRaw.slice(0, 10).map((u) => {
      const uInfo = userMap.get(u.userId) || { name: 'User', email: 'N/A' };
      return {
        userId: u.userId,
        userName: uInfo.name,
        userEmail: uInfo.email,
        totalFeedback: u.total,
        averageRating: u.avgRating,
        lastSubmittedAt: u.lastSubmittedAt,
      };
    });

    // Sentiment summary
    const positiveCount = (rawStats.byRating[4] || 0) + (rawStats.byRating[5] || 0);
    const neutralCount = rawStats.byRating[3] || 0;
    const negativeCount = (rawStats.byRating[1] || 0) + (rawStats.byRating[2] || 0);

    const overallScore = total > 0 ? parseFloat(((positiveCount - negativeCount) / total).toFixed(2)) : 0;

    const sentimentSummary = {
      overallScore,
      positiveCount,
      neutralCount,
      negativeCount,
      distribution: [
        {
          label: 'positive' as SentimentLabel,
          percentage: total > 0 ? parseFloat(((positiveCount / total) * 100).toFixed(1)) : 0,
        },
        {
          label: 'neutral' as SentimentLabel,
          percentage: total > 0 ? parseFloat(((neutralCount / total) * 100).toFixed(1)) : 0,
        },
        {
          label: 'negative' as SentimentLabel,
          percentage: total > 0 ? parseFloat(((negativeCount / total) * 100).toFixed(1)) : 0,
        },
      ],
    };

    const stats: FeedbackStatistics = {
      totalFeedback: total,
      pendingCount: rawStats.byStatus.pending || 0,
      inProgressCount: rawStats.byStatus.in_progress || 0,
      resolvedCount: rawStats.byStatus.resolved || 0,
      rejectedCount: rawStats.byStatus.rejected || 0,
      reviewedCount: rawStats.byStatus.reviewed || 0,
      averageRating: rawStats.averageRating,
      ratingsDistribution,
      categoryDistribution,
      priorityDistribution,
      toolFeedback,
      topUsers,
      sentimentSummary,
    };

    this.cache.set(cacheKey, { data: stats, timestamp: Date.now() });

    return stats;
  }

  /**
   * Export feedback in CSV, Excel, PDF, or JSON formats
   */
  public async exportFeedback(
    format: ExportFeedbackFormat,
    filter?: FeedbackQueryFilter
  ): Promise<ExportFeedbackResult> {
    const validFormats: ExportFeedbackFormat[] = ['csv', 'excel', 'pdf', 'json'];
    if (!validFormats.includes(format)) {
      throw new Error(`Unsupported export format '${format}'. Valid formats: ${validFormats.join(', ')}`);
    }

    const exportFilter: FeedbackQueryFilter = {
      ...filter,
      page: 1,
      limit: 5000, // Export limit
    };

    const { items } = await this.getFeedback(exportFilter);

    const columns: ExportColumn[] = [
      { key: 'id', header: 'Feedback ID', width: 25 },
      {
        key: 'userEmail',
        header: 'User Email',
        width: 25,
        formatter: (_, row) => (row as any).user?.email || 'N/A',
      },
      {
        key: 'toolName',
        header: 'Tool Name',
        width: 20,
        formatter: (_, row) => (row as any).tool?.name || 'General Platform',
      },
      { key: 'rating', header: 'Rating', width: 8 },
      { key: 'category', header: 'Category', width: 15 },
      { key: 'status', header: 'Status', width: 12 },
      { key: 'priority', header: 'Priority', width: 12 },
      {
        key: 'sentimentLabel',
        header: 'Sentiment',
        width: 12,
        formatter: (_, row) => (row as any).sentiment?.label || 'neutral',
      },
      {
        key: 'message',
        header: 'Message',
        width: 40,
        formatter: (val) => String(val || '').replace(/[\r\n]+/g, ' '),
      },
      {
        key: 'repliesCount',
        header: 'Admin Replies',
        width: 12,
        formatter: (_, row) => (row as any).adminReplies?.length || 0,
      },
      {
        key: 'notesCount',
        header: 'Internal Notes',
        width: 12,
        formatter: (_, row) => (row as any).internalNotes?.length || 0,
      },
      {
        key: 'createdAt',
        header: 'Created At',
        width: 22,
        formatter: (val) => (val ? new Date(val as any).toISOString() : ''),
      },
    ];

    const exportResult = buildExportResult(
      format,
      items as unknown as Record<string, unknown>[],
      columns,
      {
        title: 'Feedback Management Report',
        subtitle: `Exported on ${new Date().toISOString()}`,
      }
    );

    const downloadUrl = `/api/v1/admin/feedback/export?format=${format}&download=true`;

    return {
      format,
      fileName: exportResult.fileName,
      mimeType: exportResult.mimeType,
      content: exportResult.buffer ? exportResult.buffer.toString('utf-8') : '',
      buffer: exportResult.buffer,
      downloadUrl,
      rowCount: exportResult.rowCount,
      generatedAt: exportResult.generatedAt,
    };
  }
}

export const defaultFeedbackService = new FeedbackService();
