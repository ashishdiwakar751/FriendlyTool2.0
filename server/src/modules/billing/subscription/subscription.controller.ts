/**
 * Phase 11.4 — Subscription Engine
 * Subscription Controller
 * Express controller handling Subscription Engine endpoints:
 * - POST   /api/v1/billing/subscription
 * - PATCH  /api/v1/billing/subscription/:id/upgrade
 * - PATCH  /api/v1/billing/subscription/:id/downgrade
 * - PATCH  /api/v1/billing/subscription/:id/cancel
 * - PATCH  /api/v1/billing/subscription/:id/resume
 * - PATCH  /api/v1/billing/subscription/:id/renew
 * - POST   /api/v1/billing/subscription/:id/coupon
 * - GET    /api/v1/billing/subscription/:id
 * - GET    /api/v1/billing/subscription/:id/usage
 *
 * Wraps responses in standard ApiResponse.
 * NEVER exposes provider secrets, webhook secrets, or internal billing configs.
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import type { ISubscriptionController } from './subscription.interface.js';
import {
  defaultSubscriptionService,
  SubscriptionService,
} from './subscription.service.js';
import type {
  ApplyCouponDTO,
  CancelSubscriptionDTO,
  CreateSubscriptionDTO,
  DowngradeSubscriptionDTO,
  RenewSubscriptionDTO,
  ResumeSubscriptionDTO,
  UpgradeSubscriptionDTO,
} from './subscription.types.js';

export class SubscriptionController implements ISubscriptionController {
  private readonly service: SubscriptionService;

  constructor(service: SubscriptionService = defaultSubscriptionService) {
    this.service = service;
  }

  /**
   * Helper to safely retrieve user ID from request authentication context
   */
  private getUserId(req: Request): string {
    const user = (req as unknown as { user?: { id?: string; _id?: string; userId?: string } }).user;
    return user?.id || user?._id || user?.userId || 'guest';
  }

  /**
   * Helper to retrieve parametric subscription ID from request params
   */
  private getParamId(req: Request): string {
    const paramId = req.params['id'];
    return Array.isArray(paramId) ? paramId[0] : paramId || '';
  }

  /**
   * POST /api/v1/billing/subscription
   * Create a new subscription
   */
  public createSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const dto: CreateSubscriptionDTO = req.body;

      const result = await this.service.createSubscription(userId, dto);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(HTTP_STATUS.CREATED, result, 'Subscription created successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/billing/subscription/:id/upgrade
   * Upgrade an existing subscription to a higher plan
   */
  public upgradeSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);
      const dto: UpgradeSubscriptionDTO = req.body;

      const result = await this.service.upgradeSubscription(userId, subscriptionId, dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription upgraded successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/billing/subscription/:id/downgrade
   * Downgrade an existing subscription to a lower plan
   */
  public downgradeSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);
      const dto: DowngradeSubscriptionDTO = req.body;

      const result = await this.service.downgradeSubscription(userId, subscriptionId, dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription downgrade processed successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/billing/subscription/:id/cancel
   * Cancel a subscription
   */
  public cancelSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);
      const dto: CancelSubscriptionDTO = req.body || {};

      const result = await this.service.cancelSubscription(userId, subscriptionId, dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription cancellation processed.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/billing/subscription/:id/resume
   * Resume a scheduled-for-cancellation subscription
   */
  public resumeSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);
      const dto: ResumeSubscriptionDTO = req.body || {};

      const result = await this.service.resumeSubscription(userId, subscriptionId, dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription resumed successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/billing/subscription/:id/renew
   * Renew an existing active/grace subscription
   */
  public renewSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);
      const dto: RenewSubscriptionDTO = req.body || {};

      const result = await this.service.renewSubscription(userId, subscriptionId, dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription renewed successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/subscription/:id/coupon
   * Apply a coupon to a subscription
   */
  public applyCoupon = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);
      const dto: ApplyCouponDTO = req.body;

      const result = await this.service.applyCoupon(userId, subscriptionId, dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Coupon applied successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/billing/subscription/:id
   * Get subscription details
   */
  public getSubscriptionById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);

      const result = await this.service.getSubscriptionById(userId, subscriptionId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription details retrieved successfully.')
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/billing/subscription/:id/usage
   * Get subscription usage metrics
   */
  public getSubscriptionUsage = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const subscriptionId = this.getParamId(req);

      const result = await this.service.getSubscriptionUsage(userId, subscriptionId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, result, 'Subscription usage metrics retrieved successfully.')
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultSubscriptionController = new SubscriptionController();
