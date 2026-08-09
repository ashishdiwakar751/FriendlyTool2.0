/**
 * Admin Feedback Management - Controller
 * Express controller handling endpoints for Admin Feedback Management:
 * - GET /api/v1/admin/feedback
 * - GET /api/v1/admin/feedback/statistics
 * - GET /api/v1/admin/feedback/export
 * - GET /api/v1/admin/feedback/:id
 * - PATCH /api/v1/admin/feedback/:id/status
 * - PATCH /api/v1/admin/feedback/:id/priority
 * - POST /api/v1/admin/feedback/:id/reply
 * - POST /api/v1/admin/feedback/:id/note
 * Phase 9.7 — Feedback Management
 */

import type { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { FeedbackService, defaultFeedbackService } from './feedback.service.js';
import type { IFeedbackController } from './feedback.interface.js';
import type {
  FeedbackCategory,
  FeedbackExportFormat,
  FeedbackPriority,
  FeedbackQueryFilter,
  FeedbackStatus,
} from './feedback.types.js';

export class FeedbackController implements IFeedbackController {
  private readonly service: FeedbackService;

  constructor(service: FeedbackService = defaultFeedbackService) {
    this.service = service;
  }

  /**
   * Helper: Extracts current authenticated admin user ID and name from request
   */
  private getAdminUser(req: Request): { id: string; name?: string } {
    const user = (req as any).user || {};
    const id = user.id || user._id || user.userId || '';
    const name = user.name || user.fullName || user.username;
    return { id: String(id), name: name ? String(name) : undefined };
  }

  /**
   * GET /api/v1/admin/feedback
   * List feedback entries with filtering, search, pagination, and sorting.
   */
  public getFeedbackList = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: FeedbackQueryFilter = {
        status: req.query.status ? (req.query.status as FeedbackStatus) : undefined,
        priority: req.query.priority ? (req.query.priority as FeedbackPriority) : undefined,
        category: req.query.category ? (req.query.category as FeedbackCategory) : undefined,
        rating: req.query.rating ? parseInt(req.query.rating as string, 10) : undefined,
        minRating: req.query.minRating ? parseInt(req.query.minRating as string, 10) : undefined,
        maxRating: req.query.maxRating ? parseInt(req.query.maxRating as string, 10) : undefined,
        toolId: req.query.toolId as string | undefined,
        userId: req.query.userId as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        search: req.query.search as string | undefined,
        hasReplies: req.query.hasReplies === 'true',
        hasNotes: req.query.hasNotes === 'true',
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder === 'asc' ? 'asc' : 'desc',
      };

      const result = await this.service.getFeedback(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Feedback list retrieved successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/feedback/statistics
   * Get feedback statistics, rating breakdowns, tool/user analytics, and sentiment summary.
   */
  public getStatistics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filter: Partial<FeedbackQueryFilter> = {
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        toolId: req.query.toolId as string | undefined,
        category: req.query.category ? (req.query.category as FeedbackCategory) : undefined,
      };

      const statistics = await this.service.getStatistics(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Feedback statistics retrieved successfully', statistics)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/feedback/export
   * Export feedback report in CSV, Excel, PDF, or JSON formats.
   */
  public exportFeedback = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const format = (req.query.format as FeedbackExportFormat) || 'csv';
      const isDownload = req.query.download === 'true';

      const filter: FeedbackQueryFilter = {
        status: req.query.status ? (req.query.status as FeedbackStatus) : undefined,
        priority: req.query.priority ? (req.query.priority as FeedbackPriority) : undefined,
        category: req.query.category ? (req.query.category as FeedbackCategory) : undefined,
        rating: req.query.rating ? parseInt(req.query.rating as string, 10) : undefined,
        toolId: req.query.toolId as string | undefined,
        userId: req.query.userId as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        search: req.query.search as string | undefined,
      };

      const exportResult = await this.service.exportFeedback(format, filter);

      if (isDownload && exportResult.buffer) {
        res.setHeader('Content-Type', exportResult.mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="${exportResult.fileName}"`);
        res.status(HTTP_STATUS.OK).send(exportResult.buffer);
        return;
      }

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Feedback export generated successfully', exportResult)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/feedback/:id
   * Get single feedback detail by ID.
   */
  public getFeedbackDetails = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const feedback = await this.service.getFeedbackById(id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Feedback details retrieved successfully', feedback)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/feedback/:id/status
   * Update status of feedback entry.
   */
  public updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        res.status(HTTP_STATUS.BAD_REQUEST).json(
          new ApiResponse(HTTP_STATUS.BAD_REQUEST, 'Status field is required')
        );
        return;
      }

      const admin = this.getAdminUser(req);
      const updated = await this.service.updateFeedbackStatus(id, status as FeedbackStatus, admin.id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Feedback status updated successfully', updated)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/feedback/:id/priority
   * Update priority of feedback entry.
   */
  public updatePriority = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { priority } = req.body;

      if (!priority) {
        res.status(HTTP_STATUS.BAD_REQUEST).json(
          new ApiResponse(HTTP_STATUS.BAD_REQUEST, 'Priority field is required')
        );
        return;
      }

      const admin = this.getAdminUser(req);
      const updated = await this.service.updateFeedbackPriority(id, priority as FeedbackPriority, admin.id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Feedback priority updated successfully', updated)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/feedback/:id/reply
   * Add official admin reply to feedback.
   */
  public addReply = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const message = req.body.message || req.body.reply;

      if (!message || String(message).trim().length === 0) {
        res.status(HTTP_STATUS.BAD_REQUEST).json(
          new ApiResponse(HTTP_STATUS.BAD_REQUEST, 'Reply message is required')
        );
        return;
      }

      const admin = this.getAdminUser(req);
      const updated = await this.service.addReply(id, admin.id, String(message).trim(), admin.name);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin reply added successfully', updated)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/feedback/:id/note
   * Add internal administrative note to feedback.
   */
  public addNote = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const note = req.body.note;

      if (!note || String(note).trim().length === 0) {
        res.status(HTTP_STATUS.BAD_REQUEST).json(
          new ApiResponse(HTTP_STATUS.BAD_REQUEST, 'Internal note text is required')
        );
        return;
      }

      const admin = this.getAdminUser(req);
      const updated = await this.service.addNote(id, admin.id, String(note).trim(), admin.name);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Internal note added successfully', updated)
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultFeedbackController = new FeedbackController();
