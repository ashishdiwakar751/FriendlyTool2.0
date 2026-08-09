/**
 * Phase 12.3 — Push Notifications
 * Push Controller
 * Express controller handling Push Notification endpoints:
 * - POST /api/v1/notification/push/send
 * - POST /api/v1/notification/push/register-device
 * - POST /api/v1/notification/push/subscribe
 * - POST /api/v1/notification/push/unsubscribe
 * - GET  /api/v1/notification/push/status/:id
 *
 * Wraps responses in standard ApiResponse.
 * NEVER exposes FCM/WebPush credentials, internal filesystem paths, or secrets.
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import type { IPushController } from './push.interface.js';
import { defaultPushService, PushService } from './push.service.js';
import type {
  RegisterDeviceDTO,
  SendPushDTO,
  TopicSubscriptionDTO,
} from './push.types.js';

export class PushController implements IPushController {
  private readonly service: PushService;

  constructor(service: PushService = defaultPushService) {
    this.service = service;
    this.sendPush = this.sendPush.bind(this);
    this.registerDevice = this.registerDevice.bind(this);
    this.subscribeToTopic = this.subscribeToTopic.bind(this);
    this.unsubscribeFromTopic = this.unsubscribeFromTopic.bind(this);
    this.getPushStatus = this.getPushStatus.bind(this);
  }

  /**
   * Helper to retrieve parametric ID from request params
   */
  private getParamId(req: Request): string {
    const paramId = req.params['id'];
    return Array.isArray(paramId) ? paramId[0] : paramId || '';
  }

  /**
   * @route   POST /api/v1/notification/push/send
   * @desc    Send an immediate, queued, or scheduled push notification
   * @access  Private
   */
  public async sendPush(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: SendPushDTO = req.body;
      const result = await this.service.sendPush(dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          result.queued ? 'Push notification queued successfully' : 'Push notification dispatched successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/notification/push/register-device
   * @desc    Register or update a user device token
   * @access  Private
   */
  public async registerDevice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: RegisterDeviceDTO = req.body;
      const device = await this.service.registerDevice(dto);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          device,
          'Device token registered successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/notification/push/subscribe
   * @desc    Subscribe a device token to a notification topic
   * @access  Private
   */
  public async subscribeToTopic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: TopicSubscriptionDTO = req.body;
      const result = await this.service.subscribeToTopic(dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          `Device subscribed to topic '${dto.topic}' successfully`
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/notification/push/unsubscribe
   * @desc    Unsubscribe a device token from a notification topic
   * @access  Private
   */
  public async unsubscribeFromTopic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: TopicSubscriptionDTO = req.body;
      const result = await this.service.unsubscribeFromTopic(dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          `Device unsubscribed from topic '${dto.topic}' successfully`
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   GET /api/v1/notification/push/status/:id
   * @desc    Get push notification log status, delivery history, and attempts
   * @access  Private
   */
  public async getPushStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = this.getParamId(req);
      const status = await this.service.getPushStatus(id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          status,
          'Push notification status retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

export const defaultPushController = new PushController();
