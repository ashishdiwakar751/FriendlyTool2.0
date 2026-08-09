/**
 * Phase 12.2 — Email Notifications
 * Email Controller
 * Express controller handling Email Notification endpoints:
 * - POST /api/v1/notification/email/send
 * - POST /api/v1/notification/email/template
 * - GET  /api/v1/notification/email/status/:id
 *
 * Wraps responses in standard ApiResponse.
 * NEVER exposes SMTP credentials, internal filesystem paths, or secrets.
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import type { IEmailController } from './email.interface.js';
import { defaultEmailService, EmailService } from './email.service.js';
import type { CreateEmailTemplateDTO, SendEmailDTO } from './email.types.js';

export class EmailController implements IEmailController {
  private readonly service: EmailService;

  constructor(service: EmailService = defaultEmailService) {
    this.service = service;
    this.sendEmail = this.sendEmail.bind(this);
    this.registerTemplate = this.registerTemplate.bind(this);
    this.getEmailStatus = this.getEmailStatus.bind(this);
  }

  /**
   * Helper to retrieve parametric ID from request params
   */
  private getParamId(req: Request): string {
    const paramId = req.params['id'];
    return Array.isArray(paramId) ? paramId[0] : paramId || '';
  }

  /**
   * @route   POST /api/v1/notification/email/send
   * @desc    Send an immediate or queued email notification
   * @access  Private
   */
  public async sendEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: SendEmailDTO = req.body;
      const result = await this.service.sendEmail(dto);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result,
          result.queued ? 'Email queued successfully' : 'Email dispatched successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/notification/email/template
   * @desc    Register a new localized email template
   * @access  Private
   */
  public async registerTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: CreateEmailTemplateDTO = req.body;
      const template = await this.service.registerTemplate(dto);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          template,
          'Email template registered successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   GET /api/v1/notification/email/status/:id
   * @desc    Get email log status, delivery history, and attempts
   * @access  Private
   */
  public async getEmailStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = this.getParamId(req);
      const status = await this.service.getEmailStatus(id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          status,
          'Email status retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

export const defaultEmailController = new EmailController();
