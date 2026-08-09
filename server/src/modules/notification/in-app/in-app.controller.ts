/**
 * Phase 12.4 — In-App Notifications
 * In-App Controller
 * Express controller handling In-App Notification endpoints:
 * - POST   /api/v1/notification/in-app/send
 * - GET    /api/v1/notification/in-app
 * - GET    /api/v1/notification/in-app/:id
 * - PATCH  /api/v1/notification/in-app/:id/read
 * - PATCH  /api/v1/notification/in-app/read-all
 * - PATCH  /api/v1/notification/in-app/:id/archive
 * - DELETE /api/v1/notification/in-app/:id
 *
 * Wraps responses in standard ApiResponse.
 * NEVER exposes internal paths or secrets.
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import type { IInAppController } from './in-app.interface.js';
import { defaultInAppService, InAppService } from './in-app.service.js';
import type {
  InAppCategory,
  InAppFilterDTO,
  InAppPriority,
  SendInAppDTO,
} from './in-app.types.js';

interface AuthenticatedUser {
  id?: string;
  [key: string]: unknown;
}

export class InAppController implements IInAppController {
  private readonly service: InAppService;

  constructor(service: InAppService = defaultInAppService) {
    this.service = service;
    this.sendNotification = this.sendNotification.bind(this);
    this.getNotifications = this.getNotifications.bind(this);
    this.getNotificationById = this.getNotificationById.bind(this);
    this.markAsRead = this.markAsRead.bind(this);
    this.markAllAsRead = this.markAllAsRead.bind(this);
    this.archiveNotification = this.archiveNotification.bind(this);
    this.deleteNotification = this.deleteNotification.bind(this);
  }

  /**
   * Helper to retrieve parametric ID from request params
   */
  private getParamId(req: Request): string {
    const paramId = req.params['id'];
    return Array.isArray(paramId) ? paramId[0] : paramId || '';
  }

  /**
   * Helper to extract current user ID from Express request context
   */
  private getUserId(req: Request): string | undefined {
    const user = (req as Request & { user?: AuthenticatedUser }).user;
    if (user && typeof user.id === 'string') {
      return user.id;
    }
    return undefined;
  }

  /**
   * @route   POST /api/v1/notification/in-app/send
   * @desc    Send an immediate, queued, or broadcast in-app notification
   * @access  Private
   */
  public async sendNotification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: SendInAppDTO = req.body;
      const result = await this.service.sendNotification(dto);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          result,
          'In-app notification processed successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   GET /api/v1/notification/in-app
   * @desc    List in-app notifications with filtering, search, and pagination
   * @access  Private
   */
  public async getNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const recipientId = this.getUserId(req) || (req.query['recipientId'] as string);

      const filter: InAppFilterDTO = {
        recipientId,
        category: req.query['category'] as InAppCategory | undefined,
        priority: req.query['priority'] as InAppPriority | undefined,
        read:
          req.query['read'] === 'true'
            ? true
            : req.query['read'] === 'false'
              ? false
              : undefined,
        archived:
          req.query['archived'] === 'true'
            ? true
            : req.query['archived'] === 'false'
              ? false
              : undefined,
        search: req.query['search'] as string | undefined,
        page: req.query['page'] ? parseInt(req.query['page'] as string, 10) : 1,
        limit: req.query['limit'] ? parseInt(req.query['limit'] as string, 10) : 20,
        sortBy: req.query['sortBy'] as 'createdAt' | 'priority' | 'readAt' | undefined,
        sortOrder: req.query['sortOrder'] as 'asc' | 'desc' | undefined,
      };

      const result = await this.service.getNotifications(filter);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          'In-app notifications retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   GET /api/v1/notification/in-app/:id
   * @desc    Get details of a single in-app notification
   * @access  Private
   */
  public async getNotificationById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = this.getParamId(req);
      const recipientId = this.getUserId(req);

      const result = await this.service.getNotificationById(id, recipientId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          'In-app notification retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   PATCH /api/v1/notification/in-app/:id/read
   * @desc    Mark a single in-app notification as read
   * @access  Private
   */
  public async markAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = this.getParamId(req);
      const recipientId = this.getUserId(req);

      const result = await this.service.markAsRead(id, recipientId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          'In-app notification marked as read'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   PATCH /api/v1/notification/in-app/read-all
   * @desc    Mark all unread in-app notifications for recipient as read
   * @access  Private
   */
  public async markAllAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const recipientId = this.getUserId(req) || (req.body.recipientId as string);
      const result = await this.service.markAllAsRead(recipientId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          `Marked ${result.updatedCount} notifications as read`
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   PATCH /api/v1/notification/in-app/:id/archive
   * @desc    Archive a single in-app notification
   * @access  Private
   */
  public async archiveNotification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = this.getParamId(req);
      const recipientId = this.getUserId(req);

      const result = await this.service.archiveNotification(id, recipientId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          'In-app notification archived successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   DELETE /api/v1/notification/in-app/:id
   * @desc    Soft-delete a single in-app notification
   * @access  Private
   */
  public async deleteNotification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = this.getParamId(req);
      const recipientId = this.getUserId(req);

      const result = await this.service.deleteNotification(id, recipientId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          'In-app notification deleted successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

export const defaultInAppController = new InAppController();
