/**
 * Phase 12.2 — Email Notifications
 * Email Repository
 * Database-only persistence abstraction for EmailLog, NotificationHistory, and DeliveryAttempt.
 * NO business logic.
 */

import type { IEmailRepository } from './email.interface.js';
import type {
  DeliveryAttemptRecord,
  EmailLogRecord,
  EmailStatus,
  NotificationHistoryRecord,
} from './email.types.js';

export class EmailRepository implements IEmailRepository {
  private static instance: EmailRepository;

  private emailLogs: Map<string, EmailLogRecord> = new Map();
  private historyRecords: Map<string, NotificationHistoryRecord[]> = new Map();
  private deliveryAttempts: Map<string, DeliveryAttemptRecord[]> = new Map();

  public static getInstance(): EmailRepository {
    if (!EmailRepository.instance) {
      EmailRepository.instance = new EmailRepository();
    }
    return EmailRepository.instance;
  }

  // ==========================================
  // EmailLog Operations
  // ==========================================

  public async createEmailLog(data: Partial<EmailLogRecord>): Promise<EmailLogRecord> {
    const id = data.id || `email_log_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date();

    const record: EmailLogRecord = {
      id,
      messageId: data.messageId,
      recipient: data.recipient || '',
      sender: data.sender || 'noreply@friendlytool.com',
      subject: data.subject || '',
      textBody: data.textBody,
      htmlBody: data.htmlBody,
      status: data.status || 'pending',
      priority: data.priority || 'normal',
      scheduledAt: data.scheduledAt,
      sentAt: data.sentAt,
      deliveredAt: data.deliveredAt,
      failedAt: data.failedAt,
      errorMessage: data.errorMessage,
      attempts: data.attempts ?? 0,
      maxRetries: data.maxRetries ?? 3,
      templateId: data.templateId,
      locale: data.locale,
      metadata: data.metadata || {},
      createdAt: data.createdAt || now,
      updatedAt: now,
    };

    this.emailLogs.set(id, record);
    return { ...record };
  }

  public async findEmailLogById(id: string): Promise<EmailLogRecord | null> {
    const record = this.emailLogs.get(id);
    if (!record) return null;
    return { ...record };
  }

  public async updateEmailLog(
    id: string,
    updates: Partial<EmailLogRecord>
  ): Promise<EmailLogRecord | null> {
    const existing = this.emailLogs.get(id);
    if (!existing) return null;

    const updated: EmailLogRecord = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.emailLogs.set(id, updated);
    return { ...updated };
  }

  public async listEmailLogs(filter?: {
    status?: EmailStatus;
    recipient?: string;
    limit?: number;
    offset?: number;
  }): Promise<EmailLogRecord[]> {
    let logs = Array.from(this.emailLogs.values());

    if (filter?.status) {
      logs = logs.filter((log) => log.status === filter.status);
    }
    if (filter?.recipient) {
      logs = logs.filter((log) => log.recipient.toLowerCase().includes(filter.recipient!.toLowerCase()));
    }

    const offset = filter?.offset || 0;
    const limit = filter?.limit || 50;

    return logs.slice(offset, offset + limit).map((log) => ({ ...log }));
  }

  // ==========================================
  // NotificationHistory Operations
  // ==========================================

  public async createHistoryRecord(
    data: Partial<NotificationHistoryRecord>
  ): Promise<NotificationHistoryRecord> {
    const id = data.id || `history_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const emailLogId = data.emailLogId || '';

    const record: NotificationHistoryRecord = {
      id,
      emailLogId,
      event: data.event || 'queued',
      timestamp: data.timestamp || new Date(),
      details: data.details || {},
    };

    const existingList = this.historyRecords.get(emailLogId) || [];
    existingList.push(record);
    this.historyRecords.set(emailLogId, existingList);

    return { ...record };
  }

  public async getHistoryByEmailLogId(emailLogId: string): Promise<NotificationHistoryRecord[]> {
    const records = this.historyRecords.get(emailLogId) || [];
    return records.map((rec) => ({ ...rec }));
  }

  // ==========================================
  // DeliveryAttempt Operations
  // ==========================================

  public async createDeliveryAttempt(
    data: Partial<DeliveryAttemptRecord>
  ): Promise<DeliveryAttemptRecord> {
    const id = data.id || `attempt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const emailLogId = data.emailLogId || '';

    const record: DeliveryAttemptRecord = {
      id,
      emailLogId,
      attemptNumber: data.attemptNumber || 1,
      status: data.status || 'failed',
      response: data.response,
      error: data.error,
      durationMs: data.durationMs || 0,
      timestamp: data.timestamp || new Date(),
    };

    const existingList = this.deliveryAttempts.get(emailLogId) || [];
    existingList.push(record);
    this.deliveryAttempts.set(emailLogId, existingList);

    return { ...record };
  }

  public async getDeliveryAttemptsByEmailLogId(emailLogId: string): Promise<DeliveryAttemptRecord[]> {
    const records = this.deliveryAttempts.get(emailLogId) || [];
    return records.map((rec) => ({ ...rec }));
  }
}

export const defaultEmailRepository = EmailRepository.getInstance();
