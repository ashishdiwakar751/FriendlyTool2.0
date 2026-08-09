/**
 * Admin Tool Analytics - Types & Definitions
 * Phase 9.4 — Tool Analytics
 */

export type ToolAnalyticsTimeframe = '24h' | '7d' | '30d' | '90d' | '1y' | 'all';

export interface MetricTrend {
  value: number;
  previousValue: number;
  changePercentage: number;
  trend: 'up' | 'down' | 'neutral';
}

export interface ToolAnalyticsFilterQuery {
  timeframe?: ToolAnalyticsTimeframe;
  startDate?: string;
  endDate?: string;
  refreshCache?: boolean;
  category?: string;
  provider?: string;
  limit?: number;
}

export interface ToolUsageStat {
  toolId: string;
  toolName: string;
  category: string;
  usageCount: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  failureRate: number;
  avgProcessingTimeMs: number;
  totalStorageBytes: number;
}

export interface TopToolItem {
  toolId: string;
  toolName: string;
  category: string;
  usageCount: number;
  percentage: number;
}

export interface CategoryAnalyticsItem {
  category: string;
  totalUsage: number;
  successRate: number;
  failureRate: number;
  avgProcessingTimeMs: number;
  totalStorageBytes: number;
  percentage: number;
}

export interface UserToolUsageItem {
  userId: string;
  userEmail: string;
  userName: string;
  usageCount: number;
  favoriteTool: string;
  totalBytesProcessed: number;
}

export interface ProviderUsageItem {
  provider: string;
  modelName?: string;
  requestCount: number;
  tokenCount?: number;
  successRate: number;
  avgLatencyMs: number;
  estimatedCostUsd?: number;
}

export interface PeakUsageHourItem {
  hour: number; // 0 - 23
  label: string; // e.g., "14:00 - 15:00"
  requestCount: number;
  percentage: number;
}

export interface StorageConsumptionItem {
  toolId: string;
  toolName: string;
  category: string;
  bytesUsed: number;
  formattedSize: string;
  fileCount: number;
}

export interface AnalyticsChartPoint {
  label: string;
  date: string;
  usageCount: number;
  successCount: number;
  failureCount: number;
  avgProcessingTimeMs: number;
  storageBytes?: number;
}

export interface PredictiveAnalyticsPoint {
  date: string;
  predictedUsage: number;
  confidenceLower: number;
  confidenceUpper: number;
}

export interface GrowthMetrics {
  totalUsageTrend: MetricTrend;
  successRateTrend: MetricTrend;
  processingTimeTrend: MetricTrend;
  storageGrowthTrend: MetricTrend;
}

export interface CategorySpecificStats {
  totalCount: number;
  successRate: number;
  avgTimeMs: number;
  storageBytes: number;
}

export interface ToolAnalyticsSummary {
  overview: {
    totalUsage: number;
    totalSuccess: number;
    totalFailure: number;
    overallSuccessRate: number;
    overallFailureRate: number;
    overallAvgProcessingTimeMs: number;
    peakHourLabel: string;
    totalStorageBytes: number;
    formattedStorage: string;
  };
  growth: GrowthMetrics;
  topTools: TopToolItem[];
  leastUsedTools: TopToolItem[];
  categoryBreakdown: CategoryAnalyticsItem[];
  peakUsageHours: PeakUsageHourItem[];
  categoryStats: {
    ocr: CategorySpecificStats;
    pdf: CategorySpecificStats;
    image: CategorySpecificStats;
    ai: CategorySpecificStats;
    conversion: CategorySpecificStats;
  };
  predictiveForecast: PredictiveAnalyticsPoint[];
  generatedAt: string;
  timeframe: ToolAnalyticsTimeframe;
}

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  timeframe?: ToolAnalyticsTimeframe;
  startDate?: string;
  endDate?: string;
  category?: string;
}

export interface ExportResult {
  filename: string;
  contentType: string;
  downloadUrl: string;
  content?: string | Buffer;
}
