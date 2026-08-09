/**
 * History Engine - Core History Service
 * Integrates with existing Mongoose models (History, ActivityLog, ProcessingJob) without modifying them.
 */

import { History } from '../../../models/history.model.js';
import { ActivityLog } from '../../../models/activityLog.model.js';
import {
  IHistoryService,
  IHistoryRecord,
} from './history.interface.js';
import { HistoryFactory } from './history.factory.js';
import {
  HistoryQueryFilter,
  PaginationOptions,
  SortOptions,
  PaginatedResult,
  RetentionPolicyConfig,
  ExportOptions,
  HistoryEntryPayload,
  HistoryError,
  HistoryErrorCode,
  SortOrder,
} from './history.types.js';

export class HistoryService implements IHistoryService {
  private static instance: HistoryService;

  public static getInstance(): HistoryService {
    if (!HistoryService.instance) {
      HistoryService.instance = new HistoryService();
    }
    return HistoryService.instance;
  }

  /**
   * Record a tool execution entry into the History collection
   */
  public async recordExecution(
    payload: HistoryEntryPayload,
  ): Promise<IHistoryRecord> {
    try {
      const doc = await History.create({
        userId: payload.userId || null,
        toolId: payload.toolId || null,
        fileId: payload.fileId || null,
        toolName: payload.toolName,
        status: payload.status,
        processingTime: payload.processingTime || 0,
        downloadCount: payload.downloadCount || 0,
        ipAddress: payload.ipAddress || null,
        device: payload.device || null,
        browser: payload.browser || null,
        country: payload.country || null,
      });

      return this.mapToRecord(doc.toObject());
    } catch (error) {
      throw new HistoryError(
        `Failed to record execution history: ${(error as Error).message}`,
        HistoryErrorCode.DATABASE_ERROR,
        { payload },
      );
    }
  }

  /**
   * Record a user or system activity log into the ActivityLog collection
   */
  public async recordActivity(
    userId: string | null,
    action: string,
    ip: string,
    details?: Record<string, unknown>,
  ): Promise<void> {
    try {
      await ActivityLog.create({
        userId: userId || null,
        action,
        ip,
        status: 'success',
        details: details || null,
      });
    } catch (error) {
      console.error(
        `[HistoryService] Failed to record activity log for action "${action}":`,
        error,
      );
    }
  }

  /**
   * Query execution history with filtering, pagination, and sorting
   */
  public async queryHistory(
    filter?: HistoryQueryFilter,
    pagination?: Partial<PaginationOptions>,
    sort?: Partial<SortOptions>,
  ): Promise<PaginatedResult<IHistoryRecord>> {
    try {
      const page = Math.max(1, pagination?.page || 1);
      const limit = Math.max(1, Math.min(100, pagination?.limit || 20));
      const skip = (page - 1) * limit;

      const mongooseQuery = HistoryFactory.buildMongooseQuery(filter);
      const mongooseSort = HistoryFactory.buildMongooseSort(
        sort?.sortBy || 'createdAt',
        sort?.sortOrder || SortOrder.DESC,
      );

      const [docs, total] = await Promise.all([
        History.find(mongooseQuery)
          .sort(mongooseSort)
          .skip(skip)
          .limit(limit)
          .lean(),
        History.countDocuments(mongooseQuery),
      ]);

      const records = docs.map((doc) => this.mapToRecord(doc));
      return HistoryFactory.buildPaginatedResult(records, total, page, limit);
    } catch (error) {
      throw new HistoryError(
        `Failed to query execution history: ${(error as Error).message}`,
        HistoryErrorCode.DATABASE_ERROR,
        { filter, pagination, sort },
      );
    }
  }

  /**
   * Retrieve a consolidated activity timeline for a user
   */
  public async getUserTimeline(
    userId: string,
    pagination?: Partial<PaginationOptions>,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    try {
      const page = Math.max(1, pagination?.page || 1);
      const limit = Math.max(1, Math.min(100, pagination?.limit || 20));
      const skip = (page - 1) * limit;

      const [activities, total] = await Promise.all([
        ActivityLog.find({ userId, isDeleted: false })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ActivityLog.countDocuments({ userId, isDeleted: false }),
      ]);

      const timelineItems = activities.map((act) => ({
        id: (act as Record<string, unknown>)._id?.toString(),
        userId: (act as Record<string, unknown>).userId,
        action: (act as Record<string, unknown>).action,
        ip: (act as Record<string, unknown>).ip,
        status: (act as Record<string, unknown>).status,
        details: (act as Record<string, unknown>).details,
        createdAt: (act as Record<string, unknown>).createdAt,
      }));

      return HistoryFactory.buildPaginatedResult(timelineItems, total, page, limit);
    } catch (error) {
      throw new HistoryError(
        `Failed to fetch user timeline: ${(error as Error).message}`,
        HistoryErrorCode.DATABASE_ERROR,
        { userId },
      );
    }
  }

  /**
   * Calculate tool usage metrics (success rate, avg processing time, total executions)
   */
  public async getToolUsageMetrics(
    toolId?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<{
    totalExecutions: number;
    successRate: number;
    avgProcessingTimeMs: number;
    failedCount: number;
  }> {
    try {
      const filter: Record<string, unknown> = { isDeleted: false };
      if (toolId) filter.toolId = toolId;
      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) (filter.createdAt as Record<string, unknown>).$gte = startDate;
        if (endDate) (filter.createdAt as Record<string, unknown>).$lte = endDate;
      }

      const totalExecutions = await History.countDocuments(filter);
      if (totalExecutions === 0) {
        return {
          totalExecutions: 0,
          successRate: 0,
          avgProcessingTimeMs: 0,
          failedCount: 0,
        };
      }

      const completedCount = await History.countDocuments({
        ...filter,
        status: 'completed',
      });
      const failedCount = await History.countDocuments({
        ...filter,
        status: 'failed',
      });

      const avgResult = await History.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            avgTime: { $avg: '$processingTime' },
          },
        },
      ]);

      const avgProcessingTimeMs =
        avgResult.length > 0 ? Math.round(avgResult[0].avgTime || 0) : 0;
      const successRate = parseFloat(
        ((completedCount / totalExecutions) * 100).toFixed(2),
      );

      return {
        totalExecutions,
        successRate,
        avgProcessingTimeMs,
        failedCount,
      };
    } catch (error) {
      throw new HistoryError(
        `Failed to compute tool usage metrics: ${(error as Error).message}`,
        HistoryErrorCode.DATABASE_ERROR,
        { toolId },
      );
    }
  }

  /**
   * Apply retention policy to purge expired history records
   */
  public async applyRetentionPolicy(
    config: RetentionPolicyConfig,
  ): Promise<{ purgedCount: number; archivedCount: number }> {
    try {
      if (!config.maxAgeDays || config.maxAgeDays <= 0) {
        return { purgedCount: 0, archivedCount: 0 };
      }

      const cutoffDate = new Date(
        Date.now() - config.maxAgeDays * 24 * 60 * 60 * 1000,
      );

      const purgeResult = await History.deleteMany({
        createdAt: { $lt: cutoffDate },
      });

      return {
        purgedCount: purgeResult.deletedCount || 0,
        archivedCount: 0,
      };
    } catch (error) {
      throw new HistoryError(
        `Failed to apply retention policy: ${(error as Error).message}`,
        HistoryErrorCode.RETENTION_POLICY_ERROR,
        { config },
      );
    }
  }

  /**
   * Export execution history in specified format (CSV, JSON, PDF)
   */
  public async exportHistory(
    options: ExportOptions,
  ): Promise<Buffer | string> {
    try {
      const mongooseQuery = HistoryFactory.buildMongooseQuery(options.filter);
      const docs = await History.find(mongooseQuery).sort({ createdAt: -1 }).lean();
      const records = docs.map((doc) => this.mapToRecord(doc) as unknown as Record<string, unknown>);

      const formatter = HistoryFactory.createExportFormatter(options.format);
      return formatter.formatData(records, options);
    } catch (error) {
      throw new HistoryError(
        `Export failed for format ${options.format}: ${(error as Error).message}`,
        HistoryErrorCode.EXPORT_FAILED,
        { options },
      );
    }
  }

  private mapToRecord(doc: Record<string, unknown>): IHistoryRecord {
    return {
      id: doc._id?.toString() || '',
      userId: doc.userId ? doc.userId.toString() : undefined,
      toolId: doc.toolId ? doc.toolId.toString() : undefined,
      fileId: doc.fileId ? doc.fileId.toString() : undefined,
      toolName: (doc.toolName as string) || '',
      status: (doc.status as string) || 'pending',
      processingTime: (doc.processingTime as number) || 0,
      downloadCount: (doc.downloadCount as number) || 0,
      ipAddress: (doc.ipAddress as string) || undefined,
      device: (doc.device as string) || undefined,
      browser: (doc.browser as string) || undefined,
      country: (doc.country as string) || undefined,
      createdAt: (doc.createdAt as Date) || new Date(),
      updatedAt: (doc.updatedAt as Date) || new Date(),
    };
  }
}
