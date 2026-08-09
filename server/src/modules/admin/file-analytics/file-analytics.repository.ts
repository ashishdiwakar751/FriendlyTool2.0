/**
 * Admin File Analytics - Repository
 * Database queries ONLY. No business logic.
 * Reads data from File, History, ProcessingJob, User, Tool models.
 * Phase 9.5 — File Analytics
 */

import { File, History, User, Tool } from '../../../models/index.js';
import type { IFileAnalyticsRepository } from './file-analytics.interface.js';
import type { FileDetailSummary } from './file-analytics.types.js';

export class FileAnalyticsRepository implements IFileAnalyticsRepository {
  /**
   * Fetches total file count within optional date range.
   */
  public async getTotalFilesCount(startDate?: Date, endDate?: Date): Promise<number> {
    const filter: Record<string, unknown> = {};
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) (filter.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (filter.createdAt as Record<string, Date>).$lte = endDate;
    }
    return await File.countDocuments(filter);
  }

  /**
   * Fetches file count for a specific date window.
   */
  public async getFilesCountByDateRange(startDate: Date, endDate: Date): Promise<number> {
    return await File.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
    });
  }

  /**
   * Aggregates file count and size by MIME type.
   */
  public async getFileTypeDistribution(
    startDate?: Date,
    endDate?: Date
  ): Promise<Array<{ mimeType: string; count: number; totalSizeBytes: number }>> {
    const matchStage: Record<string, unknown> = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) (matchStage.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (matchStage.createdAt as Record<string, Date>).$lte = endDate;
    }

    const results = await File.aggregate<{
      _id: string;
      count: number;
      totalSizeBytes: number;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: '$mimeType',
          count: { $sum: 1 },
          totalSizeBytes: { $sum: '$size' },
        },
      },
      { $sort: { count: -1 } },
    ]);

    return results.map((r) => ({
      mimeType: r._id || 'unknown',
      count: r.count,
      totalSizeBytes: r.totalSizeBytes || 0,
    }));
  }

  /**
   * Aggregates total storage, average size, deleted size, active size, and provider breakdown.
   */
  public async getStorageUsageMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    totalSizeBytes: number;
    averageSizeBytes: number;
    deletedSizeBytes: number;
    activeSizeBytes: number;
    providerBreakdown: Array<{ provider: string; count: number; sizeBytes: number }>;
  }> {
    const matchStage: Record<string, unknown> = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) (matchStage.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (matchStage.createdAt as Record<string, Date>).$lte = endDate;
    }

    const overallStats = await File.aggregate<{
      totalSizeBytes: number;
      averageSizeBytes: number;
      count: number;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalSizeBytes: { $sum: '$size' },
          averageSizeBytes: { $avg: '$size' },
          count: { $sum: 1 },
        },
      },
    ]);

    const activeStats = await File.aggregate<{ activeSizeBytes: number }>([
      { $match: { ...matchStage, isDeleted: false } },
      {
        $group: {
          _id: null,
          activeSizeBytes: { $sum: '$size' },
        },
      },
    ]);

    const deletedStats = await File.aggregate<{ deletedSizeBytes: number }>([
      { $match: { ...matchStage, isDeleted: true } },
      {
        $group: {
          _id: null,
          deletedSizeBytes: { $sum: '$size' },
        },
      },
    ]);

    const providerStats = await File.aggregate<{
      _id: string;
      count: number;
      sizeBytes: number;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: '$storageProvider',
          count: { $sum: 1 },
          sizeBytes: { $sum: '$size' },
        },
      },
    ]);

    const totalSizeBytes = overallStats[0]?.totalSizeBytes || 0;
    const averageSizeBytes = Math.round(overallStats[0]?.averageSizeBytes || 0);
    const activeSizeBytes = activeStats[0]?.activeSizeBytes || 0;
    const deletedSizeBytes = deletedStats[0]?.deletedSizeBytes || 0;

    const providerBreakdown = providerStats.map((p) => ({
      provider: p._id || 'local',
      count: p.count,
      sizeBytes: p.sizeBytes || 0,
    }));

    return {
      totalSizeBytes,
      averageSizeBytes,
      activeSizeBytes,
      deletedSizeBytes,
      providerBreakdown,
    };
  }

  /**
   * Fetches largest or smallest files by size.
   */
  public async getExtremeSizeFiles(limit = 10, order: 'desc' | 'asc' = 'desc'): Promise<FileDetailSummary[]> {
    const files = await File.find({ isDeleted: false })
      .sort({ size: order === 'desc' ? -1 : 1 })
      .limit(limit)
      .populate<{ userId?: { name?: string; email?: string } }>('userId', 'name email')
      .populate<{ toolId?: { name?: string } }>('toolId', 'name')
      .lean();

    return files.map((f) => ({
      fileId: String(f._id),
      originalName: f.originalName,
      storedName: f.storedName,
      mimeType: f.mimeType,
      sizeBytes: f.size,
      sizeFormatted: '',
      storageProvider: f.storageProvider || 'local',
      userName: f.userId?.name || 'Unknown',
      userEmail: f.userId?.email || 'N/A',
      toolName: f.toolId?.name || 'Direct Upload',
      uploadedAt: f.createdAt ? new Date(f.createdAt) : new Date(),
      status: f.status || 'processed',
    }));
  }

  /**
   * Aggregates retention metrics: active, deleted, restored, expired, expiring counts.
   */
  public async getRetentionMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    activeCount: number;
    deletedCount: number;
    restoredCount: number;
    expiredCount: number;
    expiringWithin24h: number;
    expiringWithin7d: number;
  }> {
    const matchStage: Record<string, unknown> = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) (matchStage.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (matchStage.createdAt as Record<string, Date>).$lte = endDate;
    }

    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in7d = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const activeCount = await File.countDocuments({ ...matchStage, isDeleted: false });
    const deletedCount = await File.countDocuments({ ...matchStage, isDeleted: true });
    const restoredCount = await File.countDocuments({
      ...matchStage,
      isDeleted: false,
      deletedAt: { $ne: null },
    });
    const expiredCount = await File.countDocuments({
      ...matchStage,
      $or: [{ status: 'expired' }, { expiresAt: { $lte: now } }],
    });
    const expiringWithin24h = await File.countDocuments({
      ...matchStage,
      isDeleted: false,
      expiresAt: { $gt: now, $lte: in24h },
    });
    const expiringWithin7d = await File.countDocuments({
      ...matchStage,
      isDeleted: false,
      expiresAt: { $gt: now, $lte: in7d },
    });

    return {
      activeCount,
      deletedCount,
      restoredCount,
      expiredCount,
      expiringWithin24h,
      expiringWithin7d,
    };
  }

  /**
   * Detects duplicate files based on fileHash.
   */
  public async getDuplicateFiles(
    limit = 10
  ): Promise<Array<{ fileHash: string; duplicateCount: number; totalSizeBytes: number; sampleFileName: string; fileIds: string[] }>> {
    const results = await File.aggregate<{
      _id: string;
      duplicateCount: number;
      totalSizeBytes: number;
      sampleFileName: string;
      fileIds: unknown[];
    }>([
      {
        $match: {
          fileHash: { $exists: true, $ne: null },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: '$fileHash',
          duplicateCount: { $sum: 1 },
          totalSizeBytes: { $sum: '$size' },
          sampleFileName: { $first: '$originalName' },
          fileIds: { $push: '$_id' },
        },
      },
      { $match: { duplicateCount: { $gt: 1 } } },
      { $sort: { duplicateCount: -1, totalSizeBytes: -1 } },
      { $limit: limit },
    ]);

    return results.map((r) => ({
      fileHash: r._id,
      duplicateCount: r.duplicateCount,
      totalSizeBytes: r.totalSizeBytes,
      sampleFileName: r.sampleFileName,
      fileIds: r.fileIds.map((id) => String(id)),
    }));
  }

  /**
   * Aggregates storage consumption grouped by users.
   */
  public async getStorageByUsers(
    limit = 10
  ): Promise<Array<{ userId: string; userName: string; userEmail: string; fileCount: number; totalSizeBytes: number }>> {
    const results = await File.aggregate<{
      _id: unknown;
      fileCount: number;
      totalSizeBytes: number;
      userName: string;
      userEmail: string;
    }>([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$userId',
          fileCount: { $sum: 1 },
          totalSizeBytes: { $sum: '$size' },
        },
      },
      { $sort: { totalSizeBytes: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userDoc',
        },
      },
      { $unwind: { path: '$userDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          fileCount: 1,
          totalSizeBytes: 1,
          userName: { $ifNull: ['$userDoc.name', 'Unknown User'] },
          userEmail: { $ifNull: ['$userDoc.email', 'N/A'] },
        },
      },
    ]);

    return results.map((r) => ({
      userId: String(r._id),
      userName: r.userName,
      userEmail: r.userEmail,
      fileCount: r.fileCount,
      totalSizeBytes: r.totalSizeBytes,
    }));
  }

  /**
   * Aggregates storage consumption grouped by tools.
   */
  public async getStorageByTools(
    limit = 10
  ): Promise<Array<{ toolId: string; toolName: string; category: string; fileCount: number; totalSizeBytes: number }>> {
    const results = await File.aggregate<{
      _id: unknown;
      fileCount: number;
      totalSizeBytes: number;
      toolName: string;
      category: string;
    }>([
      { $match: { isDeleted: false, toolId: { $ne: null } } },
      {
        $group: {
          _id: '$toolId',
          fileCount: { $sum: 1 },
          totalSizeBytes: { $sum: '$size' },
        },
      },
      { $sort: { totalSizeBytes: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'tools',
          localField: '_id',
          foreignField: '_id',
          as: 'toolDoc',
        },
      },
      { $unwind: { path: '$toolDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          fileCount: 1,
          totalSizeBytes: 1,
          toolName: { $ifNull: ['$toolDoc.name', 'Unknown Tool'] },
          category: { $ifNull: ['$toolDoc.category', 'General'] },
        },
      },
    ]);

    return results.map((r) => ({
      toolId: String(r._id),
      toolName: r.toolName,
      category: r.category,
      fileCount: r.fileCount,
      totalSizeBytes: r.totalSizeBytes,
    }));
  }

  /**
   * Aggregates download statistics from History model.
   */
  public async getDownloadMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    totalDownloads: number;
    uniqueDownloadedFilesCount: number;
    topDownloadedFiles: FileDetailSummary[];
  }> {
    const matchStage: Record<string, unknown> = { downloadCount: { $gt: 0 } };
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) (matchStage.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (matchStage.createdAt as Record<string, Date>).$lte = endDate;
    }

    const downloadTotals = await History.aggregate<{
      totalDownloads: number;
      uniqueFiles: unknown[];
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalDownloads: { $sum: '$downloadCount' },
          uniqueFiles: { $addToSet: '$fileId' },
        },
      },
    ]);

    const totalDownloads = downloadTotals[0]?.totalDownloads || 0;
    const uniqueDownloadedFilesCount = downloadTotals[0]?.uniqueFiles?.length || 0;

    const topHistoryDownloads = await History.aggregate<{
      _id: unknown;
      downloads: number;
    }>([
      { $match: { ...matchStage, fileId: { $ne: null } } },
      {
        $group: {
          _id: '$fileId',
          downloads: { $sum: '$downloadCount' },
        },
      },
      { $sort: { downloads: -1 } },
      { $limit: 10 },
    ]);

    const fileIds = topHistoryDownloads.map((h) => h._id);
    const topFiles = await File.find({ _id: { $in: fileIds } })
      .populate<{ userId?: { name?: string; email?: string } }>('userId', 'name email')
      .populate<{ toolId?: { name?: string } }>('toolId', 'name')
      .lean();

    const topDownloadedFiles: FileDetailSummary[] = topHistoryDownloads.map((h) => {
      const file = topFiles.find((f) => String(f._id) === String(h._id));
      return {
        fileId: String(h._id),
        originalName: file?.originalName || 'File #' + String(h._id).slice(-4),
        storedName: file?.storedName || 'stored_file',
        mimeType: file?.mimeType || 'application/octet-stream',
        sizeBytes: file?.size || 0,
        sizeFormatted: '',
        storageProvider: file?.storageProvider || 'local',
        userName: file?.userId?.name || 'Unknown',
        userEmail: file?.userId?.email || 'N/A',
        toolName: file?.toolId?.name || 'Direct Download',
        uploadedAt: file?.createdAt ? new Date(file.createdAt) : new Date(),
        downloadsCount: h.downloads,
        status: file?.status || 'processed',
      };
    });

    return {
      totalDownloads,
      uniqueDownloadedFilesCount,
      topDownloadedFiles,
    };
  }

  /**
   * Aggregates daily / weekly trends for uploads, storage, downloads, and deletions.
   */
  public async getTrendsOverTime(
    startDate?: Date,
    endDate?: Date
  ): Promise<Array<{ date: string; uploads: number; downloads: number; storageBytes: number; deletedCount: number }>> {
    const matchStage: Record<string, unknown> = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) (matchStage.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (matchStage.createdAt as Record<string, Date>).$lte = endDate;
    }

    const fileTrends = await File.aggregate<{
      _id: string;
      uploads: number;
      storageBytes: number;
      deletedCount: number;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          uploads: { $sum: 1 },
          storageBytes: { $sum: '$size' },
          deletedCount: {
            $sum: { $cond: [{ $eq: ['$isDeleted', true] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const historyDownloads = await History.aggregate<{
      _id: string;
      downloads: number;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          downloads: { $sum: '$downloadCount' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const downloadMap = new Map<string, number>();
    historyDownloads.forEach((d) => downloadMap.set(d._id, d.downloads));

    return fileTrends.map((f) => ({
      date: f._id,
      uploads: f.uploads,
      downloads: downloadMap.get(f._id) || 0,
      storageBytes: f.storageBytes,
      deletedCount: f.deletedCount,
    }));
  }

  /**
   * Helper count for historical comparison date.
   */
  public async getFilesCreatedBeforeDateCount(date: Date): Promise<number> {
    return await File.countDocuments({ createdAt: { $lte: date } });
  }

  /**
   * Helper storage total for historical comparison date.
   */
  public async getFilesCreatedBeforeDateSize(date: Date): Promise<number> {
    const result = await File.aggregate<{ totalSize: number }>([
      { $match: { createdAt: { $lte: date } } },
      { $group: { _id: null, totalSize: { $sum: '$size' } } },
    ]);
    return result[0]?.totalSize || 0;
  }
}

export const defaultFileAnalyticsRepository = new FileAnalyticsRepository();
