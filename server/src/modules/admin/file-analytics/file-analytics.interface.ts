/**
 * Admin File Analytics - Interfaces
 * Contracts for Repository, Service, and Controller in Admin File Analytics
 * Phase 9.5 — File Analytics
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  FileAnalyticsFilterQuery,
  FileAnalyticsSummary,
  StorageUsageStats,
  DownloadStats,
  AnalyticsChartPoint,
  FileTypeDistributionItem,
  StorageUserConsumption,
  StorageToolConsumption,
  DuplicateFileGroup,
  RetentionStats,
  FutureArchiveAnalytics,
  FileDetailSummary,
  ExportOptions,
  ExportResult,
} from './file-analytics.types.js';

export interface IFileAnalyticsRepository {
  getTotalFilesCount(startDate?: Date, endDate?: Date): Promise<number>;
  getFilesCountByDateRange(startDate: Date, endDate: Date): Promise<number>;
  getFileTypeDistribution(startDate?: Date, endDate?: Date): Promise<Array<{
    mimeType: string;
    count: number;
    totalSizeBytes: number;
  }>>;
  getStorageUsageMetrics(startDate?: Date, endDate?: Date): Promise<{
    totalSizeBytes: number;
    averageSizeBytes: number;
    deletedSizeBytes: number;
    activeSizeBytes: number;
    providerBreakdown: Array<{ provider: string; count: number; sizeBytes: number }>;
  }>;
  getExtremeSizeFiles(limit: number, order: 'desc' | 'asc'): Promise<FileDetailSummary[]>;
  getRetentionMetrics(startDate?: Date, endDate?: Date): Promise<{
    activeCount: number;
    deletedCount: number;
    restoredCount: number;
    expiredCount: number;
    expiringWithin24h: number;
    expiringWithin7d: number;
  }>;
  getDuplicateFiles(limit?: number): Promise<Array<{
    fileHash: string;
    duplicateCount: number;
    totalSizeBytes: number;
    sampleFileName: string;
    fileIds: string[];
  }>>;
  getStorageByUsers(limit?: number): Promise<Array<{
    userId: string;
    userName: string;
    userEmail: string;
    fileCount: number;
    totalSizeBytes: number;
  }>>;
  getStorageByTools(limit?: number): Promise<Array<{
    toolId: string;
    toolName: string;
    category: string;
    fileCount: number;
    totalSizeBytes: number;
  }>>;
  getDownloadMetrics(startDate?: Date, endDate?: Date): Promise<{
    totalDownloads: number;
    uniqueDownloadedFilesCount: number;
    topDownloadedFiles: FileDetailSummary[];
  }>;
  getTrendsOverTime(startDate?: Date, endDate?: Date, interval?: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    uploads: number;
    downloads: number;
    storageBytes: number;
    deletedCount: number;
  }>>;
  getFilesCreatedBeforeDateCount(date: Date): Promise<number>;
  getFilesCreatedBeforeDateSize(date: Date): Promise<number>;
}

export interface IFileAnalyticsService {
  getAnalyticsSummary(filter?: FileAnalyticsFilterQuery): Promise<FileAnalyticsSummary>;
  getStorageAnalytics(filter?: FileAnalyticsFilterQuery): Promise<{
    storageUsage: StorageUsageStats;
    largestFiles: FileDetailSummary[];
    smallestFiles: FileDetailSummary[];
    userConsumption: StorageUserConsumption[];
    toolConsumption: StorageToolConsumption[];
    duplicateStats: {
      duplicateGroupsCount: number;
      totalDuplicateFiles: number;
      wastedSizeBytes: number;
      wastedSizeFormatted: string;
      topDuplicateGroups: DuplicateFileGroup[];
    };
    archiveAnalytics: FutureArchiveAnalytics;
  }>;
  getDownloadAnalytics(filter?: FileAnalyticsFilterQuery): Promise<DownloadStats>;
  getTrends(filter?: FileAnalyticsFilterQuery): Promise<{
    uploadTrend: AnalyticsChartPoint[];
    storageTrend: AnalyticsChartPoint[];
    futureArchiveForecast: FutureArchiveAnalytics;
  }>;
  generateExport(options: ExportOptions): Promise<ExportResult>;
}

export interface IFileAnalyticsController {
  getAnalyticsSummary(req: Request, res: Response, next: NextFunction): Promise<void>;
  getStorageAnalytics(req: Request, res: Response, next: NextFunction): Promise<void>;
  getDownloadAnalytics(req: Request, res: Response, next: NextFunction): Promise<void>;
  getTrends(req: Request, res: Response, next: NextFunction): Promise<void>;
  exportAnalytics(req: Request, res: Response, next: NextFunction): Promise<void>;
}
