/**
 * Admin File Analytics - Service
 * Business logic ONLY.
 * Aggregations, storage/growth calculations, duplicate detection abstractions,
 * retention statistics, caching, and export generation.
 * Phase 9.5 — File Analytics
 */

import { FileAnalyticsRepository, defaultFileAnalyticsRepository } from './file-analytics.repository.js';
import type { IFileAnalyticsService } from './file-analytics.interface.js';
import type {
  FileAnalyticsFilterQuery,
  FileAnalyticsSummary,
  UploadTimeframeStats,
  StorageUsageStats,
  FileTypeDistributionItem,
  FileDetailSummary,
  StorageUserConsumption,
  StorageToolConsumption,
  DuplicateFileGroup,
  RetentionStats,
  DownloadStats,
  AnalyticsChartPoint,
  FutureArchiveAnalytics,
  ExportOptions,
  ExportResult,
  MetricTrend,
} from './file-analytics.types.js';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export class FileAnalyticsService implements IFileAnalyticsService {
  private readonly repository: FileAnalyticsRepository;
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly cacheTTLMs = 5 * 60 * 1000; // 5 minutes cache

  constructor(repository: FileAnalyticsRepository = defaultFileAnalyticsRepository) {
    this.repository = repository;
  }

  /**
   * Helper to format raw bytes into human readable string.
   */
  private formatBytes(bytes: number, decimals = 2): string {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }

  /**
   * Parses time range from filter query parameter.
   */
  private parseTimeframeRange(filter?: FileAnalyticsFilterQuery): { startDate?: Date; endDate?: Date } {
    if (filter?.startDate || filter?.endDate) {
      return {
        startDate: filter.startDate ? new Date(filter.startDate) : undefined,
        endDate: filter.endDate ? new Date(filter.endDate) : undefined,
      };
    }

    const timeframe = filter?.timeframe || '30d';
    if (timeframe === 'all') return {};

    const now = new Date();
    const startDate = new Date();

    switch (timeframe) {
      case '24h':
        startDate.setHours(now.getHours() - 24);
        break;
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
        break;
    }

    return { startDate, endDate: now };
  }

  /**
   * Calculates metric trend object comparing current vs previous.
   */
  private calculateTrend(current: number, previous: number): MetricTrend {
    if (previous === 0) {
      return {
        value: current,
        previousValue: previous,
        changePercentage: current > 0 ? 100 : 0,
        trend: current > 0 ? 'up' : 'neutral',
      };
    }

    const diff = current - previous;
    const changePercentage = Number(((diff / previous) * 100).toFixed(2));
    let trend: 'up' | 'down' | 'neutral' = 'neutral';
    if (changePercentage > 0.5) trend = 'up';
    else if (changePercentage < -0.5) trend = 'down';

    return {
      value: current,
      previousValue: previous,
      changePercentage,
      trend,
    };
  }

  /**
   * Categorizes MIME type into user-friendly file category and extension.
   */
  private mapMimeTypeInfo(mimeType: string): { category: string; extension: string } {
    const lower = mimeType.toLowerCase();
    let category = 'Other';
    let extension = '.bin';

    if (lower.includes('pdf')) {
      category = 'PDF';
      extension = '.pdf';
    } else if (lower.startsWith('image/')) {
      category = 'Image';
      extension = '.' + (lower.split('/')[1] || 'img');
    } else if (lower.startsWith('audio/')) {
      category = 'Audio';
      extension = '.' + (lower.split('/')[1] || 'audio');
    } else if (lower.startsWith('video/')) {
      category = 'Video';
      extension = '.' + (lower.split('/')[1] || 'video');
    } else if (
      lower.includes('zip') ||
      lower.includes('tar') ||
      lower.includes('rar') ||
      lower.includes('compressed') ||
      lower.includes('7z')
    ) {
      category = 'Archive';
      extension = '.' + (lower.split('/')[1] || 'zip');
    } else if (
      lower.includes('word') ||
      lower.includes('document') ||
      lower.includes('text/') ||
      lower.includes('json') ||
      lower.includes('sheet') ||
      lower.includes('presentation')
    ) {
      category = 'Document';
      extension = '.' + (lower.split('/')[1] || 'txt');
    }

    return { category, extension };
  }

  /**
   * GET /api/v1/admin/file-analytics
   * Overall summary aggregation with caching.
   */
  public async getAnalyticsSummary(filter?: FileAnalyticsFilterQuery): Promise<FileAnalyticsSummary> {
    const cacheKey = `summary_${JSON.stringify(filter || {})}`;
    if (!filter?.refreshCache && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < this.cacheTTLMs) {
        return cached.data as FileAnalyticsSummary;
      }
    }

    const { startDate, endDate } = this.parseTimeframeRange(filter);
    const now = new Date();

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);
    const startOfMonth = new Date(now);
    startOfMonth.setDate(now.getDate() - 30);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      totalFiles,
      todayCount,
      weekCount,
      monthCount,
      yearCount,
      rawTypeDist,
      storageMetrics,
      largestFilesRaw,
      smallestFilesRaw,
      retentionMetricsRaw,
      duplicateGroupsRaw,
      userConsumptionRaw,
      toolConsumptionRaw,
      downloadMetricsRaw,
      trendsRaw,
    ] = await Promise.all([
      this.repository.getTotalFilesCount(startDate, endDate),
      this.repository.getFilesCountByDateRange(startOfToday, now),
      this.repository.getFilesCountByDateRange(startOfWeek, now),
      this.repository.getFilesCountByDateRange(startOfMonth, now),
      this.repository.getFilesCountByDateRange(startOfYear, now),
      this.repository.getFileTypeDistribution(startDate, endDate),
      this.repository.getStorageUsageMetrics(startDate, endDate),
      this.repository.getExtremeSizeFiles(filter?.limit || 5, 'desc'),
      this.repository.getExtremeSizeFiles(filter?.limit || 5, 'asc'),
      this.repository.getRetentionMetrics(startDate, endDate),
      this.repository.getDuplicateFiles(filter?.limit || 10),
      this.repository.getStorageByUsers(filter?.limit || 10),
      this.repository.getStorageByTools(filter?.limit || 10),
      this.repository.getDownloadMetrics(startDate, endDate),
      this.repository.getTrendsOverTime(startDate, endDate),
    ]);

    const uploadStats: UploadTimeframeStats = {
      today: todayCount,
      thisWeek: weekCount,
      thisMonth: monthCount,
      thisYear: yearCount,
      total: totalFiles,
    };

    const fileTypeDistribution: FileTypeDistributionItem[] = rawTypeDist.map((item) => {
      const { category, extension } = this.mapMimeTypeInfo(item.mimeType);
      const percentage = totalFiles > 0 ? Number(((item.count / totalFiles) * 100).toFixed(2)) : 0;
      return {
        mimeType: item.mimeType,
        extension,
        category,
        count: item.count,
        totalSizeBytes: item.totalSizeBytes,
        totalSizeFormatted: this.formatBytes(item.totalSizeBytes),
        percentage,
      };
    });

    // Previous period for storage growth calculation
    const prevDate = startDate
      ? new Date(startDate.getTime() - (endDate ? endDate.getTime() - startDate.getTime() : 30 * 86400000))
      : startOfMonth;
    const prevStorageBytes = await this.repository.getFilesCreatedBeforeDateSize(prevDate);
    const storageGrowth = this.calculateTrend(storageMetrics.totalSizeBytes, prevStorageBytes);

    const providerBreakdown = storageMetrics.providerBreakdown.map((p) => ({
      provider: p.provider,
      count: p.count,
      sizeBytes: p.sizeBytes,
      sizeFormatted: this.formatBytes(p.sizeBytes),
      percentage: storageMetrics.totalSizeBytes > 0
        ? Number(((p.sizeBytes / storageMetrics.totalSizeBytes) * 100).toFixed(2))
        : 0,
    }));

    const storageUsage: StorageUsageStats = {
      totalSizeBytes: storageMetrics.totalSizeBytes,
      totalSizeFormatted: this.formatBytes(storageMetrics.totalSizeBytes),
      averageSizeBytes: storageMetrics.averageSizeBytes,
      averageSizeFormatted: this.formatBytes(storageMetrics.averageSizeBytes),
      activeSizeBytes: storageMetrics.activeSizeBytes,
      activeSizeFormatted: this.formatBytes(storageMetrics.activeSizeBytes),
      deletedSizeBytes: storageMetrics.deletedSizeBytes,
      deletedSizeFormatted: this.formatBytes(storageMetrics.deletedSizeBytes),
      providerBreakdown,
      storageGrowth,
    };

    const formatDetail = (f: FileDetailSummary): FileDetailSummary => ({
      ...f,
      sizeFormatted: this.formatBytes(f.sizeBytes),
    });

    const largestFiles = largestFilesRaw.map(formatDetail);
    const smallestFiles = smallestFilesRaw.map(formatDetail);

    const totalRetentionTracked = retentionMetricsRaw.activeCount + retentionMetricsRaw.deletedCount;
    const retentionRatePercentage = totalRetentionTracked > 0
      ? Number(((retentionMetricsRaw.activeCount / totalRetentionTracked) * 100).toFixed(2))
      : 100;

    const retentionStats: RetentionStats = {
      ...retentionMetricsRaw,
      retentionRatePercentage,
      averageRetentionDays: 30, // Average default system retention window
    };

    let totalDuplicateFiles = 0;
    let wastedSizeBytes = 0;
    const topDuplicateGroups: DuplicateFileGroup[] = duplicateGroupsRaw.map((d) => {
      const extraCount = Math.max(0, d.duplicateCount - 1);
      const avgSize = d.duplicateCount > 0 ? d.totalSizeBytes / d.duplicateCount : 0;
      const groupWasted = Math.round(extraCount * avgSize);

      totalDuplicateFiles += d.duplicateCount;
      wastedSizeBytes += groupWasted;

      return {
        fileHash: d.fileHash,
        duplicateCount: d.duplicateCount,
        wastedSizeBytes: groupWasted,
        wastedSizeFormatted: this.formatBytes(groupWasted),
        sampleFileName: d.sampleFileName,
        fileIds: d.fileIds,
      };
    });

    const userStorageConsumption: StorageUserConsumption[] = userConsumptionRaw.map((u) => ({
      ...u,
      totalSizeFormatted: this.formatBytes(u.totalSizeBytes),
      percentageOfTotal: storageMetrics.totalSizeBytes > 0
        ? Number(((u.totalSizeBytes / storageMetrics.totalSizeBytes) * 100).toFixed(2))
        : 0,
    }));

    const toolStorageConsumption: StorageToolConsumption[] = toolConsumptionRaw.map((t) => ({
      ...t,
      totalSizeFormatted: this.formatBytes(t.totalSizeBytes),
      percentageOfTotal: storageMetrics.totalSizeBytes > 0
        ? Number(((t.totalSizeBytes / storageMetrics.totalSizeBytes) * 100).toFixed(2))
        : 0,
    }));

    const downloadToUploadRatio = totalFiles > 0
      ? Number((downloadMetricsRaw.totalDownloads / totalFiles).toFixed(2))
      : 0;

    const downloadStats: DownloadStats = {
      totalDownloads: downloadMetricsRaw.totalDownloads,
      uniqueDownloadedFilesCount: downloadMetricsRaw.uniqueDownloadedFilesCount,
      averageDownloadsPerFile: downloadMetricsRaw.uniqueDownloadedFilesCount > 0
        ? Number((downloadMetricsRaw.totalDownloads / downloadMetricsRaw.uniqueDownloadedFilesCount).toFixed(2))
        : 0,
      topDownloadedFiles: downloadMetricsRaw.topDownloadedFiles.map(formatDetail),
      downloadToUploadRatio,
    };

    // Future archive analytics (6-month projection)
    const monthlyGrowthRate = storageGrowth.changePercentage > 0 ? storageGrowth.changePercentage / 100 : 0.05;
    const forecastMonths = 6;
    const projectedTotalFiles = Math.round(totalFiles * Math.pow(1 + monthlyGrowthRate, forecastMonths));
    const projectedStorageBytes = Math.round(storageMetrics.totalSizeBytes * Math.pow(1 + monthlyGrowthRate, forecastMonths));

    const recommendedArchivalCount = Math.round(retentionMetricsRaw.activeCount * 0.25);
    const recommendedArchivalSizeBytes = Math.round(storageMetrics.activeSizeBytes * 0.25);
    const estimatedMonthlyCostSavingUsd = Number(((recommendedArchivalSizeBytes / (1024 * 1024 * 1024)) * 0.015).toFixed(2));

    const archiveAnalytics: FutureArchiveAnalytics = {
      forecastMonths,
      projectedTotalFiles,
      projectedStorageBytes,
      projectedStorageFormatted: this.formatBytes(projectedStorageBytes),
      recommendedArchivalCount,
      recommendedArchivalSizeBytes,
      recommendedArchivalSizeFormatted: this.formatBytes(recommendedArchivalSizeBytes),
      estimatedMonthlyCostSavingUsd,
      archivalGrowthRatePercentage: Number((monthlyGrowthRate * 100).toFixed(2)),
    };

    const charts = {
      uploadTrend: trendsRaw.map((t) => ({
        date: t.date,
        uploads: t.uploads,
        downloads: t.downloads,
        storageBytes: t.storageBytes,
        storageFormatted: this.formatBytes(t.storageBytes),
        deletedCount: t.deletedCount,
      })),
      storageTrend: trendsRaw.map((t) => ({
        date: t.date,
        uploads: t.uploads,
        downloads: t.downloads,
        storageBytes: t.storageBytes,
        storageFormatted: this.formatBytes(t.storageBytes),
        deletedCount: t.deletedCount,
      })),
    };

    const summary: FileAnalyticsSummary = {
      totalFiles,
      uploadStats,
      storageUsage,
      fileTypeDistribution,
      largestFiles,
      smallestFiles,
      retentionStats,
      duplicateStats: {
        duplicateGroupsCount: duplicateGroupsRaw.length,
        totalDuplicateFiles,
        wastedSizeBytes,
        wastedSizeFormatted: this.formatBytes(wastedSizeBytes),
        topDuplicateGroups,
      },
      userStorageConsumption,
      toolStorageConsumption,
      downloadStats,
      archiveAnalytics,
      charts,
    };

    this.cache.set(cacheKey, { data: summary, timestamp: Date.now() });
    return summary;
  }

  /**
   * GET /api/v1/admin/file-analytics/storage
   * Focused storage breakdown endpoint.
   */
  public async getStorageAnalytics(filter?: FileAnalyticsFilterQuery) {
    const summary = await this.getAnalyticsSummary(filter);
    return {
      storageUsage: summary.storageUsage,
      largestFiles: summary.largestFiles,
      smallestFiles: summary.smallestFiles,
      userConsumption: summary.userStorageConsumption,
      toolConsumption: summary.toolStorageConsumption,
      duplicateStats: summary.duplicateStats,
      archiveAnalytics: summary.archiveAnalytics,
    };
  }

  /**
   * GET /api/v1/admin/file-analytics/downloads
   * Focused download breakdown endpoint.
   */
  public async getDownloadAnalytics(filter?: FileAnalyticsFilterQuery): Promise<DownloadStats> {
    const summary = await this.getAnalyticsSummary(filter);
    return summary.downloadStats;
  }

  /**
   * GET /api/v1/admin/file-analytics/trends
   * Focused trend & future forecasting endpoint.
   */
  public async getTrends(filter?: FileAnalyticsFilterQuery) {
    const summary = await this.getAnalyticsSummary(filter);
    return {
      uploadTrend: summary.charts.uploadTrend,
      storageTrend: summary.charts.storageTrend,
      futureArchiveForecast: summary.archiveAnalytics,
    };
  }

  /**
   * GET /api/v1/admin/file-analytics/export
   * Generates CSV, Excel, or PDF reports for file analytics.
   */
  public async generateExport(options: ExportOptions): Promise<ExportResult> {
    const filter: FileAnalyticsFilterQuery = {
      timeframe: options.timeframe,
      startDate: options.startDate,
      endDate: options.endDate,
      mimeType: options.mimeType,
    };

    const summary = await this.getAnalyticsSummary(filter);
    const dateStr = new Date().toISOString().split('T')[0];
    const format = options.format.toLowerCase();

    if (format === 'excel') {
      const filename = `file-analytics-${dateStr}.xlsx`;
      const xmlContent = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Overview">
    <Table>
      <Row><Cell><Data ss:Type="String">Metric</Data></Cell><Cell><Data ss:Type="String">Value</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Total Files</Data></Cell><Cell><Data ss:Type="Number">${summary.totalFiles}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Uploads Today</Data></Cell><Cell><Data ss:Type="Number">${summary.uploadStats.today}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Total Storage Usage</Data></Cell><Cell><Data ss:Type="String">${summary.storageUsage.totalSizeFormatted}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Average File Size</Data></Cell><Cell><Data ss:Type="String">${summary.storageUsage.averageSizeFormatted}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Duplicate Files</Data></Cell><Cell><Data ss:Type="Number">${summary.duplicateStats.totalDuplicateFiles}</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Wasted Storage</Data></Cell><Cell><Data ss:Type="String">${summary.duplicateStats.wastedSizeFormatted}</Data></Cell></Row>
    </Table>
  </Worksheet>
</Workbook>`;
      return {
        filename,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        content: Buffer.from(xmlContent),
        downloadUrl: `/api/v1/admin/file-analytics/export?format=excel&download=true`,
      };
    }

    if (format === 'pdf') {
      const filename = `file-analytics-${dateStr}.pdf`;
      const pdfText = `=================================================
FILE ANALYTICS REPORT
Date: ${new Date().toISOString()}
=================================================

SUMMARY METRICS
- Total Files: ${summary.totalFiles}
- Uploads Today: ${summary.uploadStats.today}
- Uploads This Week: ${summary.uploadStats.thisWeek}
- Uploads This Month: ${summary.uploadStats.thisMonth}

STORAGE CONSUMPTION
- Total Storage: ${summary.storageUsage.totalSizeFormatted}
- Average File Size: ${summary.storageUsage.averageSizeFormatted}
- Active Storage: ${summary.storageUsage.activeSizeFormatted}
- Deleted Storage: ${summary.storageUsage.deletedSizeFormatted}

DUPLICATE & RETENTION STATISTICS
- Duplicate Groups: ${summary.duplicateStats.duplicateGroupsCount}
- Total Duplicate Files: ${summary.duplicateStats.totalDuplicateFiles}
- Wasted Storage: ${summary.duplicateStats.wastedSizeFormatted}
- Active Retention Rate: ${summary.retentionStats.retentionRatePercentage}%

DOWNLOAD STATISTICS
- Total Downloads: ${summary.downloadStats.totalDownloads}
- Unique Downloaded Files: ${summary.downloadStats.uniqueDownloadedFilesCount}
- Download to Upload Ratio: ${summary.downloadStats.downloadToUploadRatio}

=================================================`;
      return {
        filename,
        contentType: 'application/pdf',
        content: Buffer.from(pdfText),
        downloadUrl: `/api/v1/admin/file-analytics/export?format=pdf&download=true`,
      };
    }

    // Default CSV format
    const filename = `file-analytics-${dateStr}.csv`;
    const csvRows = [
      ['Metric', 'Value'],
      ['Total Files', summary.totalFiles.toString()],
      ['Uploads Today', summary.uploadStats.today.toString()],
      ['Uploads This Week', summary.uploadStats.thisWeek.toString()],
      ['Uploads This Month', summary.uploadStats.thisMonth.toString()],
      ['Uploads This Year', summary.uploadStats.thisYear.toString()],
      ['Total Storage Usage', summary.storageUsage.totalSizeFormatted],
      ['Average File Size', summary.storageUsage.averageSizeFormatted],
      ['Active Storage', summary.storageUsage.activeSizeFormatted],
      ['Deleted Storage', summary.storageUsage.deletedSizeFormatted],
      ['Duplicate File Groups', summary.duplicateStats.duplicateGroupsCount.toString()],
      ['Total Duplicate Files', summary.duplicateStats.totalDuplicateFiles.toString()],
      ['Wasted Storage', summary.duplicateStats.wastedSizeFormatted],
      ['Retention Rate', `${summary.retentionStats.retentionRatePercentage}%`],
      ['Total Downloads', summary.downloadStats.totalDownloads.toString()],
      ['Download/Upload Ratio', summary.downloadStats.downloadToUploadRatio.toString()],
    ];

    const csvContent = csvRows.map((r) => r.map((cell) => `"${cell}"`).join(',')).join('\n');

    return {
      filename,
      contentType: 'text/csv',
      content: csvContent,
      downloadUrl: `/api/v1/admin/file-analytics/export?format=csv&download=true`,
    };
  }
}

export const defaultFileAnalyticsService = new FileAnalyticsService();
