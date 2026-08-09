/**
 * Admin Dashboard - Interfaces & Contracts
 * Phase 9.2 — Admin Dashboard
 */

import { Request, Response, NextFunction } from 'express';
import type {
  ChartDataPoint,
  DashboardCharts,
  DashboardQueryFilter,
  DashboardSummary,
  RecentActivityItem,
  SystemOverviewWidget,
  WidgetSummary,
} from './dashboard.types.js';

export interface IDashboardRepository {
  getUserStats(startDate?: Date, endDate?: Date): Promise<{
    totalUsers: number;
    activeUsers: number;
    newUsers: number;
    onlineUsers: number;
    previousPeriodNewUsers: number;
    previousPeriodActiveUsers: number;
  }>;

  getFileStats(startDate?: Date, endDate?: Date): Promise<{
    totalFiles: number;
    todaysUploads: number;
    totalBytes: number;
    previousPeriodFiles: number;
    previousPeriodBytes: number;
  }>;

  getJobStats(startDate?: Date, endDate?: Date): Promise<{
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
  }>;

  getTopTools(limit?: number): Promise<Array<{
    toolId: string;
    toolName: string;
    category: string;
    usageCount: number;
  }>>;

  getRecentActivities(limit?: number): Promise<RecentActivityItem[]>;

  getTimeSeriesUsage(timeframe: string): Promise<ChartDataPoint[]>;

  getUserGrowthSeries(timeframe: string): Promise<ChartDataPoint[]>;

  getStorageGrowthSeries(timeframe: string): Promise<ChartDataPoint[]>;

  getTrafficOverviewSeries(timeframe: string): Promise<ChartDataPoint[]>;
}

export interface IDashboardService {
  getDashboardSummary(query?: DashboardQueryFilter): Promise<DashboardSummary>;
  getCharts(query?: DashboardQueryFilter): Promise<DashboardCharts>;
  getSystemOverview(): Promise<SystemOverviewWidget>;
  getRecentActivities(limit?: number): Promise<RecentActivityItem[]>;
  getWidgetSummary(query?: DashboardQueryFilter): Promise<WidgetSummary>;
  clearCache(): void;
}

export interface IDashboardController {
  getDashboard(req: Request, res: Response, next: NextFunction): Promise<void>;
  getCharts(req: Request, res: Response, next: NextFunction): Promise<void>;
  getSystem(req: Request, res: Response, next: NextFunction): Promise<void>;
  getActivity(req: Request, res: Response, next: NextFunction): Promise<void>;
}
