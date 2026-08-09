/**
 * Admin File Analytics - Controller
 * Express controller handling endpoints:
 * - GET /api/v1/admin/file-analytics
 * - GET /api/v1/admin/file-analytics/storage
 * - GET /api/v1/admin/file-analytics/downloads
 * - GET /api/v1/admin/file-analytics/trends
 * - GET /api/v1/admin/file-analytics/export
 * Phase 9.5 — File Analytics
 */

import type { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { FileAnalyticsService, defaultFileAnalyticsService } from './file-analytics.service.js';
import type { IFileAnalyticsController } from './file-analytics.interface.js';
import type { FileAnalyticsFilterQuery, ExportFormat, TimeframeType } from './file-analytics.types.js';

export class FileAnalyticsController implements IFileAnalyticsController {
  private readonly service: FileAnalyticsService;

  constructor(service: FileAnalyticsService = defaultFileAnalyticsService) {
    this.service = service;
  }

  /**
   * GET /api/v1/admin/file-analytics
   * Complete overview of file analytics metrics, distribution, and retention.
   */
  public getAnalyticsSummary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: FileAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as TimeframeType) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        mimeType: req.query.mimeType as string | undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 10,
        refreshCache: req.query.refresh === 'true',
      };

      const summary = await this.service.getAnalyticsSummary(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'File analytics summary retrieved successfully', summary)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/file-analytics/storage
   * Storage breakdown, consumption per user/tool, duplicate detection, and archive statistics.
   */
  public getStorageAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: FileAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as TimeframeType) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 10,
      };

      const storageData = await this.service.getStorageAnalytics(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'File storage analytics retrieved successfully', storageData)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/file-analytics/downloads
   * Download statistics, top downloaded files, and download-to-upload ratios.
   */
  public getDownloadAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: FileAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as TimeframeType) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };

      const downloadData = await this.service.getDownloadAnalytics(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'File download statistics retrieved successfully', downloadData)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/file-analytics/trends
   * Daily/weekly upload trends, storage growth, and future archival forecasts.
   */
  public getTrends = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: FileAnalyticsFilterQuery = {
        timeframe: (req.query.timeframe as TimeframeType) || '30d',
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };

      const trendsData = await this.service.getTrends(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'File analytics trends and forecasts retrieved successfully', trendsData)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/file-analytics/export
   * Export file analytics report in CSV, Excel, or PDF format.
   */
  public exportAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const format = (req.query.format as ExportFormat) || 'csv';
      const timeframe = (req.query.timeframe as TimeframeType) || '30d';
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const mimeType = req.query.mimeType as string | undefined;
      const directDownload = req.query.download === 'true';

      const exportResult = await this.service.generateExport({
        format,
        timeframe,
        startDate,
        endDate,
        mimeType,
      });

      if (directDownload && exportResult.content) {
        res.setHeader('Content-Type', exportResult.contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
        res.send(exportResult.content);
        return;
      }

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'File analytics report generated successfully', {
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

export const defaultFileAnalyticsController = new FileAnalyticsController();
