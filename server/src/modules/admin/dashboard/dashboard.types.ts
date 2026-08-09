/**
 * Admin Dashboard - Types & Definitions
 * Phase 9.2 — Admin Dashboard
 */

export type DashboardTimeframe = '24h' | '7d' | '30d' | '90d' | '1y' | 'all';

export interface MetricTrend {
  value: number;
  previousValue: number;
  changePercentage: number;
  trend: 'up' | 'down' | 'neutral';
}

export interface StorageUsageMetrics {
  totalBytes: number;
  formatted: string;
  trend: MetricTrend;
}

export interface BandwidthUsageMetrics {
  totalBytes: number;
  formatted: string;
  trend: MetricTrend;
}

export interface ProcessingJobsWidget {
  total: number;
  queued: number;
  processing: number;
  completed: number;
  failed: number;
  cancelled: number;
}

export interface QueueStatusWidget {
  activeJobs: number;
  waitingJobs: number;
  congested: boolean;
  status: 'healthy' | 'degraded' | 'congested';
}

export interface TopToolItem {
  toolId: string;
  toolName: string;
  category: string;
  usageCount: number;
  percentage: number;
}

export interface RecentActivityItem {
  id: string;
  action: string;
  userEmail?: string;
  status: 'success' | 'failure' | 'warning' | string;
  timestamp: Date;
  endpoint?: string;
  ip?: string;
}

export interface RevenueSummaryWidget {
  totalRevenue: number;
  currency: string;
  mrr: number; // Monthly Recurring Revenue
  projectedArr: number; // Annual Recurring Revenue
  activeSubscriptions: number;
  growthPercentage: number;
}

export interface SystemOverviewWidget {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptimeSeconds: number;
  memoryUsageMB: number;
  totalMemoryMB: number;
  cpuLoadPercent: number;
  activeConnections: number;
  nodeVersion: string;
  environment: string;
}

export interface ChartDataPoint {
  label: string;
  date: string;
  value: number;
  secondaryValue?: number;
}

export interface DashboardCharts {
  dailyUsage: ChartDataPoint[];
  weeklyUsage: ChartDataPoint[];
  monthlyUsage: ChartDataPoint[];
  yearlyUsage: ChartDataPoint[];
  userGrowth: ChartDataPoint[];
  toolUsage: ChartDataPoint[];
  storageGrowth: ChartDataPoint[];
  trafficOverview: ChartDataPoint[];
}

export interface WidgetSummary {
  systemOverview: SystemOverviewWidget;
  totalUsers: MetricTrend;
  activeUsers: MetricTrend;
  newUsers: MetricTrend;
  onlineUsers: number;
  totalFiles: MetricTrend;
  todaysUploads: number;
  storageUsage: StorageUsageMetrics;
  bandwidthUsage: BandwidthUsageMetrics;
  processingJobs: ProcessingJobsWidget;
  queueStatus: QueueStatusWidget;
  successRate: number;
  failureRate: number;
  avgProcessingTimeMs: number;
  topTools: TopToolItem[];
  recentActivities: RecentActivityItem[];
  revenueSummary: RevenueSummaryWidget;
}

export interface DashboardQueryFilter {
  timeframe?: DashboardTimeframe;
  startDate?: string;
  endDate?: string;
  refreshCache?: boolean;
}

export interface DashboardSummary {
  widgets: WidgetSummary;
  charts: DashboardCharts;
  generatedAt: string;
  timeframe: DashboardTimeframe;
}
