/**
 * Admin Tool Analytics - Controller
 * Express controller handling endpoints:
 * - GET /api/v1/admin/tool-analytics
 * - GET /api/v1/admin/tool-analytics/trends
 * - GET /api/v1/admin/tool-analytics/tools
 * - GET /api/v1/admin/tool-analytics/providers
 * - GET /api/v1/admin/tool-analytics/export
 * Phase 9.4 — Tool Analytics
 */

import type { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ToolAnalyticsService, defaultToolAnalyticsService } from './tool-analytics.service.js';
import type { IToolAnalyticsController } from './tool-analytics.interface.js';
import type { ToolAnalyticsFilterQuery, ExportFormat, ToolAnalyticsTimeframe } from './tool-analytics.types.js';

export class ToolAnalyticsController implements IToolAnalyticsController {
  private readonly service: ToolAnalyticsService;

  constructor(service: ToolAnalyticsService = defaultToolAnalyticsService) {
    this.service = service;
  }

  /**
   * GET /api/v1/admin/tool-analytics
   * Returns overview summary, tool usage stats, category metrics, peak hours, and growth trends.
   */
  public getAnalyticsSummary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: ToolAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as ToolAnalyticsTimeframe) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        category: req.query.category as string | undefined,
        refreshCache: req.query.refresh === 'true',
      };

      const summary = await this.service.getAnalyticsSummary(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Tool analytics summary retrieved successfully', summary)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/tool-analytics/trends
   * Returns daily, weekly, monthly, yearly usage trends & predictive forecast points.
   */
  public getTrends = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: ToolAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as ToolAnalyticsTimeframe) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };

      const trends = await this.service.getTrends(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Tool usage trends and forecasts retrieved successfully', trends)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/tool-analytics/tools
   * Returns top/least used tools, detailed stats, user-wise usage, and storage consumption.
   */
  public getTools = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: ToolAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as ToolAnalyticsTimeframe) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        category: req.query.category as string | undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      };

      const toolBreakdown = await this.service.getToolBreakdown(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Detailed tool analytics breakdown retrieved successfully', toolBreakdown)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/tool-analytics/providers
   * Returns AI provider usage, latency, tokens, cost estimates, and category stats.
   */
  public getProviders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: ToolAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as ToolAnalyticsTimeframe) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };

      const providerAnalytics = await this.service.getProviderAnalytics(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Provider AI usage analytics retrieved successfully', providerAnalytics)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/tool-analytics/export
   * Exports tool analytics report in CSV, Excel, or PDF format.
   */
  public exportAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const format = (req.query.format as ExportFormat) || 'csv';
      const timeframe = (req.query.timeframe as ToolAnalyticsTimeframe) || '30d';
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const category = req.query.category as string | undefined;
      const directDownload = req.query.download === 'true';

      const exportResult = await this.service.generateExport({
        format,
        timeframe,
        startDate,
        endDate,
        category,
      });

      if (directDownload && exportResult.content) {
        res.setHeader('Content-Type', exportResult.contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
        res.send(exportResult.content);
        return;
      }

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Tool analytics report generated successfully', {
          filename: exportResult.filename,
          contentType: exportResult.contentType,
          downloadUrl: exportResult.downloadUrl,
        })
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultToolAnalyticsController = new ToolAnalyticsController();
