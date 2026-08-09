import mongoose from 'mongoose';
import { History } from '../../../models/history.model.js';
import { File } from '../../../models/file.model.js';
import { ActivityLog } from '../../../models/activityLog.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { Tool } from '../../../models/tool.model.js';
import { IHistory } from '../../../interfaces/history.interface.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';

export interface GetHistoryOptions {
  page?: number;
  limit?: number;
  status?: string;
  toolName?: string;
}

export class HistoryService {
  /**
   * Retrieve paginated history records for a user
   */
  public static async getUserHistory(
    userId: string,
    options: GetHistoryOptions = {}
  ): Promise<{ history: IHistory[]; total: number; page: number; pages: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {
      userId,
      isDeleted: false,
    };

    if (options.status) {
      query.status = options.status;
    }

    if (options.toolName) {
      query.toolName = options.toolName;
    }

    const [history, total] = await Promise.all([
      History.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('fileId', 'originalName mimeType size url')
        .exec(),
      History.countDocuments(query),
    ]);

    return {
      history,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get a single history item by ID
   */
  public static async getHistoryById(userId: string, historyId: string): Promise<IHistory> {
    const record = await History.findOne({
      _id: historyId,
      userId,
      isDeleted: false,
    })
      .populate('fileId', 'originalName mimeType size url')
      .exec();

    if (!record) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'History record not found');
    }

    return record;
  }

  /**
   * Soft delete a history item
   */
  public static async deleteHistory(userId: string, historyId: string): Promise<void> {
    const record = await History.findOne({
      _id: historyId,
      userId,
      isDeleted: false,
    });

    if (!record) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'History record not found');
    }

    record.isDeleted = true;
    record.deletedAt = new Date();
    await record.save();
  }

  /**
   * Calculate dashboard overview metrics for user
   */
  public static async getDashboardOverview(userId: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);

    const [
      filesProcessed,
      storageResult,
      downloadResult,
      aiCount,
      processingQueueCount,
      activeTasksCount,
    ] = await Promise.all([
      History.countDocuments({ userId, isDeleted: false, status: 'completed' }),
      File.aggregate([
        { $match: { userId: userObjId, isDeleted: false } },
        { $group: { _id: null, totalSize: { $sum: '$size' } } },
      ]),
      History.aggregate([
        { $match: { userId: userObjId, isDeleted: false } },
        { $group: { _id: null, totalDownloads: { $sum: '$downloadCount' } } },
      ]),
      History.countDocuments({
        userId,
        isDeleted: false,
        toolName: { $regex: /ai|ocr|summary|translate/i },
      }),
      ProcessingJob.countDocuments({
        userId,
        isDeleted: false,
        status: { $in: ['queued', 'processing'] },
      }),
      ProcessingJob.countDocuments({
        userId,
        isDeleted: false,
        status: 'processing',
      }),
    ]);

    const storageUsedBytes = storageResult[0]?.totalSize || 0;
    const downloadsCount = downloadResult[0]?.totalDownloads || 0;

    return {
      filesProcessed,
      filesProcessedTrendPercentage: 0,
      storageUsedBytes,
      storageLimitBytes: 10 * 1024 * 1024 * 1024, // 10 GB
      downloadsCount,
      downloadsTrendPercentage: 0,
      aiCreditsUsed: aiCount * 10,
      aiCreditsLimit: 1000,
      processingQueueCount,
      activeTasksCount,
      favoriteToolsCount: 4,
    };
  }

  /**
   * Get user activities audit log entries
   */
  public static async getUserActivities(userId: string, limit = 10) {
    const activities = await ActivityLog.find({ userId, isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    if (activities.length > 0) {
      return activities.map((act) => ({
        id: act._id.toString(),
        action: act.action,
        details:
          typeof act.details === 'string'
            ? act.details
            : act.details
              ? JSON.stringify(act.details)
              : `Endpoint: ${act.endpoint || 'Internal Operation'}`,
        timestamp: act.createdAt ? new Date(act.createdAt).toISOString() : new Date().toISOString(),
        status:
          act.status === 'success'
            ? 'success'
            : act.status === 'warning'
              ? 'warning'
              : act.status === 'failure'
                ? 'error'
                : 'info',
        iconName: act.action.toLowerCase().includes('pdf')
          ? 'FileArchive'
          : act.action.toLowerCase().includes('ocr')
            ? 'ScanText'
            : act.action.toLowerCase().includes('ai')
              ? 'Sparkles'
              : act.action.toLowerCase().includes('login') || act.action.toLowerCase().includes('auth')
                ? 'ShieldCheck'
                : 'Activity',
      }));
    }

    // Fallback to History records if no ActivityLog documents exist
    const historyList = await History.find({ userId, isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return historyList.map((h) => ({
      id: h._id.toString(),
      action: `${h.toolName} operation`,
      details: `Processed file with status: ${h.status}`,
      timestamp: h.createdAt ? new Date(h.createdAt).toISOString() : new Date().toISOString(),
      status:
        h.status === 'completed'
          ? 'success'
          : h.status === 'failed'
            ? 'error'
            : 'info',
      iconName: h.toolName.toLowerCase().includes('pdf')
        ? 'FileArchive'
        : h.toolName.toLowerCase().includes('ocr')
          ? 'ScanText'
          : 'Sparkles',
    }));
  }

  /**
   * Get usage statistics breakdown for charts
   */
  public static async getUsageStats(userId: string, range: string = 'weekly') {
    const now = new Date();
    let labels: string[] = [];

    if (range === 'daily') {
      labels = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'];
    } else if (range === 'monthly') {
      labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
    } else {
      // weekly
      labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    }

    const userObjId = new mongoose.Types.ObjectId(userId);
    const historyCounts = await History.aggregate([
      { $match: { userId: userObjId, isDeleted: false } },
      {
        $group: {
          _id: { $dayOfWeek: '$createdAt' },
          count: { $sum: 1 },
        },
      },
    ]);

    const dayMap: Record<number, number> = {};
    historyCounts.forEach((hc) => {
      dayMap[hc._id] = hc.count;
    });

    return labels.map((label, idx) => {
      const count = range === 'weekly' ? (dayMap[idx + 1] || 0) : 0;
      return {
        label,
        date: now.toISOString().split('T')[0],
        filesProcessed: count,
        storageUsedMB: count * 5,
        aiCredits: count * 10,
      };
    });
  }

  /**
   * Get storage usage breakdown per file type category
   */
  public static async getStorageBreakdown(userId: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const breakdownResult = await File.aggregate([
      { $match: { userId: userObjId, isDeleted: false } },
      {
        $group: {
          _id: '$mimeType',
          bytesUsed: { $sum: '$size' },
          fileCount: { $sum: 1 },
        },
      },
    ]);

    let totalBytes = 0;
    const categoryMap: Record<string, { bytesUsed: number; fileCount: number; color: string }> = {
      PDF: { bytesUsed: 0, fileCount: 0, color: '#6366f1' },
      Image: { bytesUsed: 0, fileCount: 0, color: '#ec4899' },
      OCR: { bytesUsed: 0, fileCount: 0, color: '#10b981' },
      AI: { bytesUsed: 0, fileCount: 0, color: '#8b5cf6' },
      Other: { bytesUsed: 0, fileCount: 0, color: '#64748b' },
    };

    breakdownResult.forEach((item) => {
      const mime = (item._id || '').toLowerCase();
      totalBytes += item.bytesUsed || 0;

      let cat = 'Other';
      if (mime.includes('pdf')) cat = 'PDF';
      else if (mime.includes('image') || mime.includes('png') || mime.includes('jpeg') || mime.includes('jpg')) cat = 'Image';
      else if (mime.includes('text') || mime.includes('ocr')) cat = 'OCR';
      else if (mime.includes('json') || mime.includes('ai')) cat = 'AI';

      categoryMap[cat].bytesUsed += item.bytesUsed || 0;
      categoryMap[cat].fileCount += item.fileCount || 0;
    });

    return Object.entries(categoryMap).map(([category, info]) => {
      const percentage = totalBytes > 0 ? parseFloat(((info.bytesUsed / totalBytes) * 100).toFixed(1)) : 0;
      return {
        category,
        bytesUsed: info.bytesUsed,
        fileCount: info.fileCount,
        percentage,
        color: info.color,
      };
    });
  }

  /**
   * Get available tool shortcuts with usage statistics
   */
  public static async getToolShortcuts(userId: string) {
    const tools = await Tool.find({ status: 'active', isDeleted: false }).lean().exec();

    if (tools.length > 0) {
      return Promise.all(
        tools.map(async (t) => {
          const usageCount = await History.countDocuments({
            userId,
            toolName: t.toolName,
            isDeleted: false,
          });
          return {
            id: t._id.toString(),
            name: t.toolName,
            category: t.category,
            description: t.description,
            icon: t.icon || 'Sparkles',
            route: `/${t.category === 'converter' || t.category === 'utility' ? 'pdf' : t.category}`,
            isFavorite: true,
            usageCount,
            badge: t.isPremium ? 'Pro' : undefined,
          };
        })
      );
    }

    const defaultTools = [
      {
        id: 'tool-pdf-compress',
        name: 'Compress PDF',
        category: 'pdf',
        description: 'Shrink PDF file sizes up to 90% without quality loss',
        icon: 'FileArchive',
        route: '/pdf',
        isFavorite: true,
        badge: 'Popular',
      },
      {
        id: 'tool-ai-ocr',
        name: 'AI OCR Extractor',
        category: 'ocr',
        description: 'Extract multi-lingual text from images & scanned documents',
        icon: 'ScanText',
        route: '/ai',
        isFavorite: true,
        badge: 'AI Powered',
      },
      {
        id: 'tool-ai-summary',
        name: 'Document Summarizer',
        category: 'ai',
        description: 'Generate instant key insights & summaries from long docs',
        icon: 'Sparkles',
        route: '/ai',
        isFavorite: true,
        badge: 'Fast',
      },
      {
        id: 'tool-pdf-merge',
        name: 'Merge PDF',
        category: 'pdf',
        description: 'Combine multiple PDF documents into a single file',
        icon: 'Merge',
        route: '/pdf',
        isFavorite: true,
      },
      {
        id: 'tool-image-convert',
        name: 'Image Converter',
        category: 'image',
        description: 'Convert between PNG, JPG, WebP, SVG and HEIC formats',
        icon: 'Image',
        route: '/image',
        isFavorite: false,
      },
      {
        id: 'tool-ai-translate',
        name: 'AI Translator',
        category: 'ai',
        description: 'Context-aware document translation in 50+ languages',
        icon: 'Languages',
        route: '/ai',
        isFavorite: false,
      },
    ];

    return Promise.all(
      defaultTools.map(async (t) => {
        const usageCount = await History.countDocuments({
          userId,
          toolName: t.name,
          isDeleted: false,
        });
        return {
          ...t,
          usageCount,
        };
      })
    );
  }

  /**
   * Get active user tasks in processing queue
   */
  public static async getQueueStatus(userId: string) {
    const jobs = await ProcessingJob.find({
      userId,
      isDeleted: false,
      status: { $in: ['queued', 'processing'] },
    })
      .sort({ createdAt: -1 })
      .exec();

    return jobs.map((job) => ({
      id: job._id.toString(),
      taskName: job.jobType || 'File Processing',
      tool: job.jobType,
      progress: job.progress || 0,
      status: job.status,
      queuedAt: job.createdAt ? new Date(job.createdAt).toISOString() : new Date().toISOString(),
    }));
  }
}

