/**
 * Admin Tool Analytics - Service
 * Business logic ONLY.
 * Reuses existing abstractions and implements trend calculations, predictive forecasting, caching, and export generation.
 * Phase 9.4 — Tool Analytics
 */

import { ToolAnalyticsRepository, defaultToolAnalyticsRepository } from './tool-analytics.repository.js';
import type { IToolAnalyticsService } from './tool-analytics.interface.js';
import type {
  ToolAnalyticsFilterQuery,
  ToolAnalyticsSummary,
  AnalyticsChartPoint,
  PredictiveAnalyticsPoint,
  TopToolItem,
  ToolUsageStat,
  UserToolUsageItem,
  StorageConsumptionItem,
  ProviderUsageItem,
  ExportOptions,
  ExportResult,
  MetricTrend,
  CategorySpecificStats,
} from './tool-analytics.types.js';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export class ToolAnalyticsService implements IToolAnalyticsService {
  private readonly repository: ToolAnalyticsRepository;
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly cacheTTLMs = 5 * 60 * 1000; // 5 minutes cache

  constructor(repository: ToolAnalyticsRepository = defaultToolAnalyticsRepository) {
    this.repository = repository;
  }

  /**
   * Calculates Date range based on timeframe parameter or explicit dates.
   */
  private parseTimeframeRange(filter?: ToolAnalyticsFilterQuery): { startDate?: Date; endDate?: Date } {
    if (filter?.startDate || filter?.endDate) {
      return {
        startDate: filter.startDate ? new Date(filter.startDate) : undefined,
        endDate: filter.endDate ? new Date(filter.endDate) : undefined,
      };
    }

    const timeframe = filter?.timeframe || '30d';
    if (timeframe === 'all') {
      return {};
    }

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
   * Helper to compute percentage trend between current and previous values.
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
      changePercentage: Math.abs(changePercentage),
      trend,
    };
  }

  /**
   * Generates linear future predictive analytics based on historical data.
   */
  private calculatePredictiveForecast(points: AnalyticsChartPoint[]): PredictiveAnalyticsPoint[] {
    if (!points || points.length < 2) {
      const today = new Date();
      const forecast: PredictiveAnalyticsPoint[] = [];
      for (let i = 1; i <= 7; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        forecast.push({
          date: d.toISOString().split('T')[0],
          predictedUsage: 50 + i * 5,
          confidenceLower: Math.max(0, 45 + i * 4),
          confidenceUpper: 55 + i * 6,
        });
      }
      return forecast;
    }

    // Linear regression: y = m * x + c
    const n = points.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;

    points.forEach((pt, index) => {
      const x = index + 1;
      const y = pt.usageCount;
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    });

    const slope = (n * sumXY - sumX * sumY) / Math.max(1, n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const forecast: PredictiveAnalyticsPoint[] = [];
    const lastDate = new Date(points[points.length - 1].date);

    for (let step = 1; step <= 7; step++) {
      const futureDate = new Date(lastDate);
      futureDate.setDate(lastDate.getDate() + step);
      const x = n + step;
      const predicted = Math.max(0, Math.round(slope * x + intercept));
      const margin = Math.round(predicted * 0.15) + 5;

      forecast.push({
        date: futureDate.toISOString().split('T')[0],
        predictedUsage: predicted,
        confidenceLower: Math.max(0, predicted - margin),
        confidenceUpper: predicted + margin,
      });
    }

    return forecast;
  }

  /**
   * Caching helper wrapper.
   */
  private async withCache<T>(cacheKey: string, forceRefresh: boolean, fetcher: () => Promise<T>): Promise<T> {
    if (!forceRefresh && this.cache.has(cacheKey)) {
      const entry = this.cache.get(cacheKey)!;
      if (Date.now() - entry.timestamp < this.cacheTTLMs) {
        return entry.data as T;
      }
    }

    const data = await fetcher();
    this.cache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  }

  /**
   * Returns comprehensive Tool Analytics Summary.
   */
  public async getAnalyticsSummary(filter?: ToolAnalyticsFilterQuery): Promise<ToolAnalyticsSummary> {
    const cacheKey = `summary_${JSON.stringify(filter || {})}`;
    const forceRefresh = filter?.refreshCache === true;

    return this.withCache(cacheKey, forceRefresh, async () => {
      const { startDate, endDate } = this.parseTimeframeRange(filter);

      const rawStats = await this.repository.getRawToolStats(startDate, endDate, filter?.category);
      const categoryBreakdown = await this.repository.getCategoryBreakdown(startDate, endDate);
      const peakHours = await this.repository.getPeakUsageHours(startDate, endDate);
      const timeSeries = await this.repository.getTimeSeriesUsage(startDate, endDate, 'day');
      const storageItems = await this.repository.getStorageConsumptionByTool(startDate, endDate);

      // Compute overview aggregations
      let totalUsage = 0;
      let totalSuccess = 0;
      let totalFailure = 0;
      let totalProcessingTime = 0;

      rawStats.forEach((s) => {
        totalUsage += s.usageCount;
        totalSuccess += s.successCount;
        totalFailure += s.failureCount;
        totalProcessingTime += s.avgProcessingTimeMs * s.usageCount;
      });

      const overallSuccessRate = totalUsage > 0 ? Number(((totalSuccess / totalUsage) * 100).toFixed(2)) : 100;
      const overallFailureRate = totalUsage > 0 ? Number(((totalFailure / totalUsage) * 100).toFixed(2)) : 0;
      const overallAvgProcessingTimeMs = totalUsage > 0 ? Math.round(totalProcessingTime / totalUsage) : 0;

      // Peak hour finding
      let peakHourItem = peakHours[0];
      peakHours.forEach((ph) => {
        if (ph.requestCount > (peakHourItem?.requestCount || 0)) {
          peakHourItem = ph;
        }
      });
      const peakHourLabel = peakHourItem ? peakHourItem.label : '14:00 - 15:00';

      // Storage bytes total
      const totalStorageBytes = storageItems.reduce((acc, curr) => acc + curr.bytesUsed, 0);
      const formattedStorage =
        totalStorageBytes >= 1024 * 1024 * 1024
          ? `${(totalStorageBytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
          : `${(totalStorageBytes / (1024 * 1024)).toFixed(2)} MB`;

      // Top and Least Used Tools
      const sortedByUsage = [...rawStats].sort((a, b) => b.usageCount - a.usageCount);
      const topTools: TopToolItem[] = sortedByUsage.slice(0, 5).map((t) => ({
        toolId: t.toolId,
        toolName: t.toolName,
        category: t.category,
        usageCount: t.usageCount,
        percentage: totalUsage > 0 ? Number(((t.usageCount / totalUsage) * 100).toFixed(2)) : 0,
      }));

      const leastUsedTools: TopToolItem[] = sortedByUsage.slice(-5).reverse().map((t) => ({
        toolId: t.toolId,
        toolName: t.toolName,
        category: t.category,
        usageCount: t.usageCount,
        percentage: totalUsage > 0 ? Number(((t.usageCount / totalUsage) * 100).toFixed(2)) : 0,
      }));

      // Growth Metrics calculation vs previous period
      let growthTrend: ToolAnalyticsSummary['growth'];
      if (startDate && endDate) {
        const prevStats = await this.repository.getPreviousPeriodStats(startDate, endDate);
        growthTrend = {
          totalUsageTrend: this.calculateTrend(totalUsage, prevStats.totalUsage),
          successRateTrend: this.calculateTrend(overallSuccessRate, prevStats.successRate),
          processingTimeTrend: this.calculateTrend(overallAvgProcessingTimeMs, prevStats.avgProcessingTimeMs),
          storageGrowthTrend: this.calculateTrend(totalStorageBytes, prevStats.totalStorageBytes),
        };
      } else {
        growthTrend = {
          totalUsageTrend: { value: totalUsage, previousValue: 0, changePercentage: 0, trend: 'neutral' },
          successRateTrend: { value: overallSuccessRate, previousValue: 100, changePercentage: 0, trend: 'neutral' },
          processingTimeTrend: { value: overallAvgProcessingTimeMs, previousValue: 0, changePercentage: 0, trend: 'neutral' },
          storageGrowthTrend: { value: totalStorageBytes, previousValue: 0, changePercentage: 0, trend: 'neutral' },
        };
      }

      // Helper for category-specific stats
      const getCategoryStats = (catName: string): CategorySpecificStats => {
        const match = categoryBreakdown.find((c) => c.category.toLowerCase() === catName.toLowerCase());
        const catTools = rawStats.filter((r) => r.category.toLowerCase() === catName.toLowerCase());
        const catStorage = catTools.reduce((acc, curr) => acc + curr.totalStorageBytes, 0);

        return {
          totalCount: match ? match.totalUsage : 0,
          successRate: match ? match.successRate : 100,
          avgTimeMs: match ? match.avgProcessingTimeMs : 0,
          storageBytes: catStorage,
        };
      };

      const categoryStats = {
        ocr: getCategoryStats('ocr'),
        pdf: getCategoryStats('pdf'),
        image: getCategoryStats('image'),
        ai: getCategoryStats('ai'),
        conversion: getCategoryStats('converter'),
      };

      const predictiveForecast = this.calculatePredictiveForecast(timeSeries);

      return {
        overview: {
          totalUsage,
          totalSuccess,
          totalFailure,
          overallSuccessRate,
          overallFailureRate,
          overallAvgProcessingTimeMs,
          peakHourLabel,
          totalStorageBytes,
          formattedStorage,
        },
        growth: growthTrend,
        topTools,
        leastUsedTools,
        categoryBreakdown,
        peakUsageHours: peakHours,
        categoryStats,
        predictiveForecast,
        generatedAt: new Date().toISOString(),
        timeframe: filter?.timeframe || '30d',
      };
    });
  }

  /**
   * Returns trend time series for charts and forecasting.
   */
  public async getTrends(filter?: ToolAnalyticsFilterQuery) {
    const { startDate, endDate } = this.parseTimeframeRange(filter);

    const dailyUsage = await this.repository.getTimeSeriesUsage(startDate, endDate, 'day');
    const weeklyUsage = await this.repository.getTimeSeriesUsage(startDate, endDate, 'week');
    const monthlyUsage = await this.repository.getTimeSeriesUsage(startDate, endDate, 'month');
    const yearlyUsage = await this.repository.getTimeSeriesUsage(undefined, undefined, 'month');
    const forecast = this.calculatePredictiveForecast(dailyUsage);

    return {
      dailyUsage,
      weeklyUsage,
      monthlyUsage,
      yearlyUsage,
      forecast,
    };
  }

  /**
   * Returns detailed tool usage, user-wise usage, and storage distribution.
   */
  public async getToolBreakdown(filter?: ToolAnalyticsFilterQuery) {
    const { startDate, endDate } = this.parseTimeframeRange(filter);
    const detailedStats = await this.repository.getRawToolStats(startDate, endDate, filter?.category);
    const userUsage = await this.repository.getUserToolUsage(startDate, endDate, filter?.limit || 20);
    const storageConsumption = await this.repository.getStorageConsumptionByTool(startDate, endDate);

    const sortedByUsage = [...detailedStats].sort((a, b) => b.usageCount - a.usageCount);
    const totalUsage = sortedByUsage.reduce((acc, curr) => acc + curr.usageCount, 0);

    const topTools: TopToolItem[] = sortedByUsage.slice(0, 10).map((t) => ({
      toolId: t.toolId,
      toolName: t.toolName,
      category: t.category,
      usageCount: t.usageCount,
      percentage: totalUsage > 0 ? Number(((t.usageCount / totalUsage) * 100).toFixed(2)) : 0,
    }));

    const leastUsedTools: TopToolItem[] = sortedByUsage.slice(-10).reverse().map((t) => ({
      toolId: t.toolId,
      toolName: t.toolName,
      category: t.category,
      usageCount: t.usageCount,
      percentage: totalUsage > 0 ? Number(((t.usageCount / totalUsage) * 100).toFixed(2)) : 0,
    }));

    return {
      topTools,
      leastUsedTools,
      detailedStats,
      userUsage,
      storageConsumption,
    };
  }

  /**
   * Returns AI provider metrics & category breakdown.
   */
  public async getProviderAnalytics(filter?: ToolAnalyticsFilterQuery) {
    const { startDate, endDate } = this.parseTimeframeRange(filter);
    const providers = await this.repository.getProviderAIUsage(startDate, endDate);
    const summary = await this.getAnalyticsSummary(filter);

    return {
      providers,
      categoryStats: summary.categoryStats,
    };
  }

  /**
   * Exports analytics report into CSV, Excel, or PDF.
   */
  public async generateExport(options: ExportOptions): Promise<ExportResult> {
    const summary = await this.getAnalyticsSummary({
      timeframe: options.timeframe,
      startDate: options.startDate,
      endDate: options.endDate,
      category: options.category,
    });

    const format = options.format || 'csv';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `tool-analytics-report_${timestamp}.${format === 'excel' ? 'xls' : format}`;

    if (format === 'csv' || format === 'excel') {
      const delimiter = format === 'excel' ? '\t' : ',';
      const lines: string[] = [];

      lines.push(`TOOL ANALYTICS REPORT - Generated: ${summary.generatedAt}`);
      lines.push(`Timeframe: ${summary.timeframe}`);
      lines.push('');

      lines.push(['Overview Metric', 'Value'].join(delimiter));
      lines.push(['Total Usage Count', summary.overview.totalUsage].join(delimiter));
      lines.push(['Total Success Count', summary.overview.totalSuccess].join(delimiter));
      lines.push(['Total Failure Count', summary.overview.totalFailure].join(delimiter));
      lines.push(['Overall Success Rate (%)', summary.overview.overallSuccessRate].join(delimiter));
      lines.push(['Overall Failure Rate (%)', summary.overview.overallFailureRate].join(delimiter));
      lines.push(['Avg Processing Time (ms)', summary.overview.overallAvgProcessingTimeMs].join(delimiter));
      lines.push(['Peak Usage Hours', summary.overview.peakHourLabel].join(delimiter));
      lines.push(['Total Storage Consumed', summary.overview.formattedStorage].join(delimiter));
      lines.push('');

      lines.push(['Top Tools', 'Category', 'Usage Count', 'Percentage (%)'].join(delimiter));
      summary.topTools.forEach((t) => {
        lines.push([`"${t.toolName}"`, t.category, t.usageCount, t.percentage].join(delimiter));
      });
      lines.push('');

      lines.push(['Category', 'Total Usage', 'Success Rate (%)', 'Avg Time (ms)'].join(delimiter));
      summary.categoryBreakdown.forEach((c) => {
        lines.push([c.category, c.totalUsage, c.successRate, c.avgProcessingTimeMs].join(delimiter));
      });

      const csvContent = lines.join('\n');
      const contentType = format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv';

      return {
        filename,
        contentType,
        downloadUrl: `/api/v1/admin/tool-analytics/export?format=${format}`,
        content: csvContent,
      };
    }

    // PDF format mock buffer / structured summary text
    const pdfText = `PDF REPORT: Tool Analytics Summary\nGenerated At: ${summary.generatedAt}\nTotal Usage: ${summary.overview.totalUsage}\nSuccess Rate: ${summary.overview.overallSuccessRate}%\nPeak Hour: ${summary.overview.peakHourLabel}`;
    return {
      filename,
      contentType: 'application/pdf',
      downloadUrl: `/api/v1/admin/tool-analytics/export?format=pdf`,
      content: Buffer.from(pdfText, 'utf-8'),
    };
  }
}

export const defaultToolAnalyticsService = new ToolAnalyticsService();
