/**
 * Admin Tool Analytics - Interfaces
 * Phase 9.4 — Tool Analytics
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  ToolAnalyticsFilterQuery,
  ToolAnalyticsSummary,
  ToolUsageStat,
  TopToolItem,
  CategoryAnalyticsItem,
  UserToolUsageItem,
  ProviderUsageItem,
  PeakUsageHourItem,
  StorageConsumptionItem,
  AnalyticsChartPoint,
  PredictiveAnalyticsPoint,
  ExportOptions,
  ExportResult,
} from './tool-analytics.types.js';

export interface IToolAnalyticsRepository {
  getRawToolStats(
    startDate?: Date,
    endDate?: Date,
    category?: string
  ): Promise<ToolUsageStat[]>;

  getCategoryBreakdown(
    startDate?: Date,
    endDate?: Date
  ): Promise<CategoryAnalyticsItem[]>;

  getUserToolUsage(
    startDate?: Date,
    endDate?: Date,
    limit?: number
  ): Promise<UserToolUsageItem[]>;

  getProviderAIUsage(
    startDate?: Date,
    endDate?: Date
  ): Promise<ProviderUsageItem[]>;

  getPeakUsageHours(
    startDate?: Date,
    endDate?: Date
  ): Promise<PeakUsageHourItem[]>;

  getStorageConsumptionByTool(
    startDate?: Date,
    endDate?: Date
  ): Promise<StorageConsumptionItem[]>;

  getTimeSeriesUsage(
    startDate?: Date,
    endDate?: Date,
    interval?: 'hour' | 'day' | 'week' | 'month'
  ): Promise<AnalyticsChartPoint[]>;

  getPreviousPeriodStats(
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalUsage: number;
    successRate: number;
    avgProcessingTimeMs: number;
    totalStorageBytes: number;
  }>;
}

export interface IToolAnalyticsService {
  getAnalyticsSummary(
    filter?: ToolAnalyticsFilterQuery
  ): Promise<ToolAnalyticsSummary>;

  getTrends(
    filter?: ToolAnalyticsFilterQuery
  ): Promise<{
    dailyUsage: AnalyticsChartPoint[];
    weeklyUsage: AnalyticsChartPoint[];
    monthlyUsage: AnalyticsChartPoint[];
    yearlyUsage: AnalyticsChartPoint[];
    forecast: PredictiveAnalyticsPoint[];
  }>;

  getToolBreakdown(
    filter?: ToolAnalyticsFilterQuery
  ): Promise<{
    topTools: TopToolItem[];
    leastUsedTools: TopToolItem[];
    detailedStats: ToolUsageStat[];
    userUsage: UserToolUsageItem[];
    storageConsumption: StorageConsumptionItem[];
  }>;

  getProviderAnalytics(
    filter?: ToolAnalyticsFilterQuery
  ): Promise<{
    providers: ProviderUsageItem[];
    categoryStats: ToolAnalyticsSummary['categoryStats'];
  }>;

  generateExport(options: ExportOptions): Promise<ExportResult>;
}

export interface IToolAnalyticsController {
  getAnalyticsSummary(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void>;

  getTrends(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void>;

  getTools(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void>;

  getProviders(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void>;

  exportAnalytics(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void>;
}
