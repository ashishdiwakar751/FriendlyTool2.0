/**
 * Phase 12.2 — Email Notifications
 * Email Interfaces & Contracts
 * Pure interfaces for Email Repository, SMTP Transport, Email Service, and Email Controller.
 */

import type { Request, Response, NextFunction } from 'express';
import type { NotificationTemplate } from '../notification.types.js';
import type {
  CreateEmailTemplateDTO,
  DeliveryAttemptRecord,
  EmailLogRecord,
  EmailSendResponseDTO,
  EmailStatus,
  EmailStatusResponseDTO,
  NotificationHistoryRecord,
  SendEmailDTO,
} from './email.types.js';

/**
 * Repository Contract: Database operations ONLY (EmailLog, NotificationHistory, DeliveryAttempt).
 * Pure CRUD / Query methods, zero business logic.
 */
export interface IEmailRepository {
  createEmailLog(data: Partial<EmailLogRecord>): Promise<EmailLogRecord>;
  findEmailLogById(id: string): Promise<EmailLogRecord | null>;
  updateEmailLog(id: string, updates: Partial<EmailLogRecord>): Promise<EmailLogRecord | null>;
  listEmailLogs(filter?: {
    status?: EmailStatus;
    recipient?: string;
    limit?: number;
    offset?: number;
  }): Promise<EmailLogRecord[]>;

  createHistoryRecord(data: Partial<NotificationHistoryRecord>): Promise<NotificationHistoryRecord>;
  getHistoryByEmailLogId(emailLogId: string): Promise<NotificationHistoryRecord[]>;

  createDeliveryAttempt(data: Partial<DeliveryAttemptRecord>): Promise<DeliveryAttemptRecord>;
  getDeliveryAttemptsByEmailLogId(emailLogId: string): Promise<DeliveryAttemptRecord[]>;
}

/**
 * SMTP Transport Contract: Abstract SMTP driver for sending emails.
 */
export interface ISMTPTransport {
  sendMail(options: {
    to: string;
    from: string;
    cc?: string;
    bcc?: string;
    replyTo?: string;
    subject: string;
    text?: string;
    html?: string;
    attachments?: Array<{ filename: string; content?: string | Buffer; contentType?: string; cid?: string }>;
  }): Promise<{ messageId: string; accepted: string[]; rejected: string[] }>;
  verifyConnection(): Promise<boolean>;
}

/**
 * Email Service Contract: High-level business logic orchestration for email notifications.
 */
export interface IEmailService {
  sendEmail(dto: SendEmailDTO): Promise<EmailSendResponseDTO>;
  registerTemplate(dto: CreateEmailTemplateDTO): Promise<NotificationTemplate>;
  getEmailStatus(id: string): Promise<EmailStatusResponseDTO>;
}

/**
 * Email Controller Contract: Express request handlers.
 */
export interface IEmailController {
  sendEmail(req: Request, res: Response, next: NextFunction): Promise<void>;
  registerTemplate(req: Request, res: Response, next: NextFunction): Promise<void>;
  getEmailStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
}
