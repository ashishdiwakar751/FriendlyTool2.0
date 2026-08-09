/**
 * Admin File Analytics - Types
 * Data structures, options, filter queries, and metric definitions for Admin File Analytics
 * Phase 9.5 — File Analytics
 */

export type TimeframeType = '24h' | '7d' | '30d' | '90d' | '1y' | 'all';

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface FileAnalyticsFilterQuery {
  timeframe?: TimeframeType;
  startDate?: string;
  endDate?: string;
  mimeType?: string;
  userId?: string;
  toolId?: string;
  limit?: number;
  refreshCache?: boolean;
}

export interface MetricTrend {
  value: number;
  previousValue: number;
  changePercentage: number;
  trend: 'up' | 'down' | 'neutral';
}

export interface UploadTimeframeStats {
  today: number;
  thisWeek: number;
  thisMonth: number;
  thisYear: number;
  total: number;
}

export interface FileTypeDistributionItem {
  mimeType: string;
  extension: string;
  category: string;
  count: number;
  totalSizeBytes: number;
  totalSizeFormatted: string;
  percentage: number;
}

export interface StorageProviderBreakdown {
  provider: string;
  count: number;
  sizeBytes: number;
  sizeFormatted: string;
  percentage: number;
}

export interface StorageUsageStats {
  totalSizeBytes: number;
  totalSizeFormatted: string;
  averageSizeBytes: number;
  averageSizeFormatted: string;
  deletedSizeBytes: number;
  deletedSizeFormatted: string;
  activeSizeBytes: number;
  activeSizeFormatted: string;
  providerBreakdown: StorageProviderBreakdown[];
  storageGrowth: MetricTrend;
}

export interface FileDetailSummary {
  fileId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  sizeFormatted: string;
  storageProvider: string;
  userName?: string;
  userEmail?: string;
  toolName?: string;
  uploadedAt: Date;
  downloadsCount?: number;
  status: string;
}

export interface StorageUserConsumption {
  userId: string;
  userName: string;
  userEmail: string;
  fileCount: number;
  totalSizeBytes: number;
  totalSizeFormatted: string;
  percentageOfTotal: number;
}

export interface StorageToolConsumption {
  toolId: string;
  toolName: string;
  category: string;
  fileCount: number;
  totalSizeBytes: number;
  totalSizeFormatted: string;
  percentageOfTotal: number;
}

export interface DuplicateFileGroup {
  fileHash: string;
  duplicateCount: number;
  wastedSizeBytes: number;
  wastedSizeFormatted: string;
  sampleFileName: string;
  fileIds: string[];
}

export interface RetentionStats {
  activeCount: number;
  deletedCount: number;
  restoredCount: number;
  expiredCount: number;
  expiringWithin24h: number;
  expiringWithin7d: number;
  retentionRatePercentage: number;
  averageRetentionDays: number;
}

export interface DownloadStats {
  totalDownloads: number;
  uniqueDownloadedFilesCount: number;
  averageDownloadsPerFile: number;
  topDownloadedFiles: FileDetailSummary[];
  downloadToUploadRatio: number;
}

export interface AnalyticsChartPoint {
  date: string;
  uploads: number;
  downloads: number;
  storageBytes: number;
  storageFormatted: string;
  deletedCount: number;
}

export interface FutureArchiveAnalytics {
  forecastMonths: number;
  projectedTotalFiles: number;
  projectedStorageBytes: number;
  projectedStorageFormatted: string;
  recommendedArchivalCount: number;
  recommendedArchivalSizeBytes: number;
  recommendedArchivalSizeFormatted: string;
  estimatedMonthlyCostSavingUsd: number;
  archivalGrowthRatePercentage: number;
}

export interface FileAnalyticsSummary {
  totalFiles: number;
  uploadStats: UploadTimeframeStats;
  storageUsage: StorageUsageStats;
  fileTypeDistribution: FileTypeDistributionItem[];
  largestFiles: FileDetailSummary[];
  smallestFiles: FileDetailSummary[];
  retentionStats: RetentionStats;
  duplicateStats: {
    duplicateGroupsCount: number;
    totalDuplicateFiles: number;
    wastedSizeBytes: number;
    wastedSizeFormatted: string;
    topDuplicateGroups: DuplicateFileGroup[];
  };
  userStorageConsumption: StorageUserConsumption[];
  toolStorageConsumption: StorageToolConsumption[];
  downloadStats: DownloadStats;
  archiveAnalytics: FutureArchiveAnalytics;
  charts: {
    uploadTrend: AnalyticsChartPoint[];
    storageTrend: AnalyticsChartPoint[];
  };
}

export interface ExportOptions {
  format: ExportFormat;
  timeframe?: TimeframeType;
  startDate?: string;
  endDate?: string;
  mimeType?: string;
}

export interface ExportResult {
  filename: string;
  contentType: string;
  downloadUrl?: string;
  content?: Buffer | string;
}
