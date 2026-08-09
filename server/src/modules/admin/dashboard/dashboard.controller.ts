/**
 * Admin Dashboard - Controller
 * Express controller handling Admin Dashboard endpoints:
 * - GET /api/v1/admin/dashboard
 * - GET /api/v1/admin/dashboard/charts
 * - GET /api/v1/admin/dashboard/system
 * - GET /api/v1/admin/dashboard/activity
 * Phase 9.2 — Admin Dashboard
 */

import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { DashboardService, defaultDashboardService } from './dashboard.service.js';
import type { IDashboardController } from './dashboard.interface.js';
import type { DashboardQueryFilter, DashboardTimeframe } from './dashboard.types.js';

export class DashboardController implements IDashboardController {
  private readonly service: DashboardService;

  constructor(service: DashboardService = defaultDashboardService) {
    this.service = service;
  }

  /**
   * GET /api/v1/admin/dashboard
   * Returns complete Admin Dashboard Summary including Widgets, Charts, and Stats.
   */
  public getDashboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const timeframe = (req.query.timeframe as DashboardTimeframe) || (req.query.timeRange as DashboardTimeframe) || '30d';
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const refreshCache = req.query.refresh === 'true';

      const filter: DashboardQueryFilter = {
        timeframe,
        startDate,
        endDate,
        refreshCache,
      };

      const summary = await this.service.getDashboardSummary(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin dashboard summary retrieved successfully', summary)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/dashboard/charts
   * Returns chart data series (daily, weekly, monthly, yearly, user growth, tool usage, storage, traffic).
   */
  public getCharts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const timeframe = (req.query.timeframe as DashboardTimeframe) || '30d';
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const refreshCache = req.query.refresh === 'true';

      const filter: DashboardQueryFilter = {
        timeframe,
        startDate,
        endDate,
        refreshCache,
      };

      const charts = await this.service.getCharts(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin dashboard charts retrieved successfully', charts)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/dashboard/system
   * Returns System Overview, Uptime, Memory, CPU Load, Health Summary.
   */
  public getSystem = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const systemOverview = await this.service.getSystemOverview();

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'System overview retrieved successfully', systemOverview)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/dashboard/activity
   * Returns Recent Activities log stream.
   */
  public getActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const safeLimit = isNaN(limit) || limit <= 0 ? 10 : Math.min(limit, 100);

      const activities = await this.service.getRecentActivities(safeLimit);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Recent activities retrieved successfully', activities)
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultDashboardController = new DashboardController();
