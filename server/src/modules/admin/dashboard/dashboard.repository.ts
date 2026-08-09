/**
 * Admin Dashboard - Repository
 * Database queries ONLY. No business logic.
 * Reads data from Users, Files, ProcessingJob, History, ActivityLog, Tool models.
 * Phase 9.2 — Admin Dashboard
 */

import { User, File, ProcessingJob, History, ActivityLog, Tool } from '../../../models/index.js';
import type { IDashboardRepository } from './dashboard.interface.js';
import type { ChartDataPoint, RecentActivityItem } from './dashboard.types.js';

export class DashboardRepository implements IDashboardRepository {
  /**
   * Reads user counts, active users, online users, new users, and previous period counts.
   */
  public async getUserStats(startDate?: Date, endDate?: Date): Promise<{
    totalUsers: number;
    activeUsers: number;
    newUsers: number;
    onlineUsers: number;
    previousPeriodNewUsers: number;
    previousPeriodActiveUsers: number;
  }> {
    const now = new Date();
    const fifteenMinsAgo = new Date(now.getTime() - 15 * 60 * 1000);

    const totalUsers = await User.countDocuments({ isDeleted: false });
    const onlineUsers = await User.countDocuments({
      isDeleted: false,
      lastLogin: { $gte: fifteenMinsAgo },
    });

    const currentFilter: Record<string, unknown> = { isDeleted: false };
    if (startDate || endDate) {
      currentFilter.createdAt = {};
      if (startDate) (currentFilter.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (currentFilter.createdAt as Record<string, Date>).$lte = endDate;
    }

    const newUsers = await User.countDocuments(currentFilter);
    const activeUsers = await User.countDocuments({
      isDeleted: false,
      status: 'active',
      ...(startDate || endDate
        ? {
            lastLogin: {
              ...(startDate ? { $gte: startDate } : {}),
              ...(endDate ? { $lte: endDate } : {}),
            },
          }
        : {}),
    });

    // Calculate previous period stats for trend analysis
    let previousPeriodNewUsers = 0;
    let previousPeriodActiveUsers = 0;
    if (startDate && endDate) {
      const duration = endDate.getTime() - startDate.getTime();
      const prevStartDate = new Date(startDate.getTime() - duration);
      const prevEndDate = startDate;

      previousPeriodNewUsers = await User.countDocuments({
        isDeleted: false,
        createdAt: { $gte: prevStartDate, $lt: prevEndDate },
      });

      previousPeriodActiveUsers = await User.countDocuments({
        isDeleted: false,
        status: 'active',
        lastLogin: { $gte: prevStartDate, $lt: prevEndDate },
      });
    }

    return {
      totalUsers,
      activeUsers,
      newUsers,
      onlineUsers,
      previousPeriodNewUsers,
      previousPeriodActiveUsers,
    };
  }

  /**
   * Reads file statistics, total uploads, storage volume, and today's uploads.
   */
  public async getFileStats(startDate?: Date, endDate?: Date): Promise<{
    totalFiles: number;
    todaysUploads: number;
    totalBytes: number;
    previousPeriodFiles: number;
    previousPeriodBytes: number;
  }> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const totalFiles = await File.countDocuments({ isDeleted: false });
    const todaysUploads = await File.countDocuments({
      isDeleted: false,
      createdAt: { $gte: startOfToday },
    });

    const storageAggregate = await File.aggregate<{ totalSize: number }>([
      { $match: { isDeleted: false } },
      { $group: { _id: null, totalSize: { $sum: '$size' } } },
    ]);
    const totalBytes = storageAggregate[0]?.totalSize || 0;

    let previousPeriodFiles = 0;
    let previousPeriodBytes = 0;
    if (startDate && endDate) {
      const duration = endDate.getTime() - startDate.getTime();
      const prevStartDate = new Date(startDate.getTime() - duration);
      const prevEndDate = startDate;

      previousPeriodFiles = await File.countDocuments({
        isDeleted: false,
        createdAt: { $gte: prevStartDate, $lt: prevEndDate },
      });

      const prevStorageAgg = await File.aggregate<{ totalSize: number }>([
        {
          $match: {
            isDeleted: false,
            createdAt: { $gte: prevStartDate, $lt: prevEndDate },
          },
        },
        { $group: { _id: null, totalSize: { $sum: '$size' } } },
      ]);
      previousPeriodBytes = prevStorageAgg[0]?.totalSize || 0;
    }

    return {
      totalFiles,
      todaysUploads,
      totalBytes,
      previousPeriodFiles,
      previousPeriodBytes,
    };
  }

  /**
   * Reads job processing metrics, success/failure counts, avg time, and bandwidth.
   */
  public async getJobStats(startDate?: Date, endDate?: Date): Promise<{
    totalJobs: number;
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled: number;
    successRate: number;
    failureRate: number;
    avgProcessingTimeMs: number;
    bandwidthBytes: number;
    previousPeriodBandwidthBytes: number;
  }> {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) (filter.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (filter.createdAt as Record<string, Date>).$lte = endDate;
    }

    const totalJobs = await ProcessingJob.countDocuments(filter);
    const queued = await ProcessingJob.countDocuments({ ...filter, status: 'queued' });
    const processing = await ProcessingJob.countDocuments({ ...filter, status: 'processing' });
    const completed = await ProcessingJob.countDocuments({ ...filter, status: 'completed' });
    const failed = await ProcessingJob.countDocuments({ ...filter, status: 'failed' });
    const cancelled = await ProcessingJob.countDocuments({ ...filter, status: 'cancelled' });

    const totalFinished = completed + failed;
    const successRate = totalFinished > 0 ? Number(((completed / totalFinished) * 100).toFixed(2)) : 100;
    const failureRate = totalFinished > 0 ? Number(((failed / totalFinished) * 100).toFixed(2)) : 0;

    // Average processing time from History engine logs
    const historyAvgAgg = await History.aggregate<{ avgTime: number }>([
      { $match: { isDeleted: false, status: 'completed' } },
      { $group: { _id: null, avgTime: { $avg: '$processingTime' } } },
    ]);
    const avgProcessingTimeMs = historyAvgAgg[0]?.avgTime ? Math.round(historyAvgAgg[0].avgTime) : 0;

    // Bandwidth metrics based on processed file size in completed jobs
    const fileBytesAgg = await File.aggregate<{ totalBytes: number }>([
      { $match: { isDeleted: false, status: 'processed' } },
      { $group: { _id: null, totalBytes: { $sum: '$size' } } },
    ]);
    const bandwidthBytes = fileBytesAgg[0]?.totalBytes || 0;

    let previousPeriodBandwidthBytes = 0;
    if (startDate && endDate) {
      const duration = endDate.getTime() - startDate.getTime();
      const prevStartDate = new Date(startDate.getTime() - duration);
      const prevEndDate = startDate;

      const prevBandwidthAgg = await File.aggregate<{ totalBytes: number }>([
        {
          $match: {
            isDeleted: false,
            status: 'processed',
            createdAt: { $gte: prevStartDate, $lt: prevEndDate },
          },
        },
        { $group: { _id: null, totalBytes: { $sum: '$size' } } },
      ]);
      previousPeriodBandwidthBytes = prevBandwidthAgg[0]?.totalBytes || 0;
    }

    return {
      totalJobs,
      queued,
      processing,
      completed,
      failed,
      cancelled,
      successRate,
      failureRate,
      avgProcessingTimeMs,
      bandwidthBytes,
      previousPeriodBandwidthBytes,
    };
  }

  /**
   * Reads top used tools sorted by usage count.
   */
  public async getTopTools(limit = 5): Promise<Array<{
    toolId: string;
    toolName: string;
    category: string;
    usageCount: number;
  }>> {
    const tools = await Tool.find({ isDeleted: false })
      .sort({ usageCount: -1 })
      .limit(limit)
      .select('_id toolName category usageCount')
      .lean();

    return tools.map((t) => ({
      toolId: String(t._id),
      toolName: t.toolName,
      category: t.category,
      usageCount: t.usageCount || 0,
    }));
  }

  /**
   * Reads recent system & user activity logs (execution logs).
   * Sanitizes output so internal file paths / secrets are stripped.
   */
  public async getRecentActivities(limit = 10): Promise<RecentActivityItem[]> {
    const logs = await ActivityLog.find({ isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('userId', 'email')
      .lean();

    return logs.map((log) => {
      const userObj = log.userId as { email?: string } | null;
      return {
        id: String(log._id),
        action: log.action,
        userEmail: userObj?.email || 'System / Anonymous',
        status: log.status,
        timestamp: (log as unknown as { createdAt: Date }).createdAt || new Date(),
        endpoint: log.endpoint || undefined,
        ip: log.ip || undefined,
      };
    });
  }

  /**
   * Reads usage timeseries aggregation based on timeframe grouping.
   */
  public async getTimeSeriesUsage(timeframe: string): Promise<ChartDataPoint[]> {
    return this.aggregateTimeSeries(History, 'createdAt', timeframe);
  }

  /**
   * Reads user registration growth timeseries.
   */
  public async getUserGrowthSeries(timeframe: string): Promise<ChartDataPoint[]> {
    return this.aggregateTimeSeries(User, 'createdAt', timeframe);
  }

  /**
   * Reads storage volume growth timeseries.
   */
  public async getStorageGrowthSeries(timeframe: string): Promise<ChartDataPoint[]> {
    const dateFormat = this.getDateFormatForTimeframe(timeframe);
    const agg = await File.aggregate<{ _id: string; totalBytes: number }>([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          totalBytes: { $sum: '$size' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return agg.map((item) => ({
      label: item._id,
      date: item._id,
      value: item.totalBytes,
    }));
  }

  /**
   * Reads traffic volume & API activity timeseries.
   */
  public async getTrafficOverviewSeries(timeframe: string): Promise<ChartDataPoint[]> {
    return this.aggregateTimeSeries(ActivityLog, 'createdAt', timeframe);
  }

  /**
   * Generic time-series aggregation builder for mongo collections.
   */
  private async aggregateTimeSeries(
    model: typeof User | typeof File | typeof ProcessingJob | typeof History | typeof ActivityLog,
    dateField: string,
    timeframe: string
  ): Promise<ChartDataPoint[]> {
    const dateFormat = this.getDateFormatForTimeframe(timeframe);
    const agg = await model.aggregate<{ _id: string; count: number }>([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: `$${dateField}` } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return agg.map((item) => ({
      label: item._id,
      date: item._id,
      value: item.count,
    }));
  }

  private getDateFormatForTimeframe(timeframe: string): string {
    switch (timeframe) {
      case '24h':
        return '%Y-%m-%d %H:00';
      case '7d':
      case '30d':
      case '90d':
        return '%Y-%m-%d';
      case '1y':
      case 'all':
        return '%Y-%m';
      default:
        return '%Y-%m-%d';
    }
  }
}

export const defaultDashboardRepository = new DashboardRepository();
