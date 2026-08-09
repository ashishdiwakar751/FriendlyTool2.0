/**
 * Phase 12.2 — Email Notifications
 * Email Types, Enums & DTOs
 * Pure TypeScript types for Email Notification Module.
 */

// ==========================================
// Enums & Base Types
// ==========================================

export type EmailPriority = 'low' | 'normal' | 'high' | 'urgent';

export type EmailStatus =
  | 'draft'
  | 'pending'
  | 'queued'
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'retried'
  | 'cancelled';

export interface EmailAddressObject {
  name?: string;
  email: string;
}

export type EmailAddress = string | EmailAddressObject;

export interface EmailAttachment {
  filename: string;
  content?: string | Buffer;
  path?: string;
  contentType?: string;
  disposition?: 'inline' | 'attachment';
  cid?: string;
  sizeBytes?: number;
}

export interface EmailInlineImage {
  cid: string;
  filename?: string;
  content?: string | Buffer;
  path?: string;
  contentType: string;
}

export interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth?: {
    user: string;
    pass: string;
  };
  fromEmail?: string;
  fromName?: string;
  pool?: boolean;
  maxConnections?: number;
  timeoutMs?: number;
}

// ==========================================
// Domain Models (Repository Entities)
// ==========================================

export interface EmailLogRecord {
  id: string;
  messageId?: string;
  recipient: string;
  sender: string;
  subject: string;
  textBody?: string;
  htmlBody?: string;
  status: EmailStatus;
  priority: EmailPriority;
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  errorMessage?: string;
  attempts: number;
  maxRetries: number;
  templateId?: string;
  locale?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationHistoryRecord {
  id: string;
  emailLogId: string;
  event: 'queued' | 'sending' | 'sent' | 'delivered' | 'bounced' | 'failed' | 'retried';
  timestamp: Date;
  details?: Record<string, unknown>;
}

export interface DeliveryAttemptRecord {
  id: string;
  emailLogId: string;
  attemptNumber: number;
  status: 'success' | 'failed';
  response?: string;
  error?: string;
  durationMs: number;
  timestamp: Date;
}

// ==========================================
// DTOs
// ==========================================

export interface SendEmailDTO {
  to: EmailAddress | EmailAddress[];
  cc?: EmailAddress | EmailAddress[];
  bcc?: EmailAddress | EmailAddress[];
  from?: EmailAddress;
  replyTo?: EmailAddress;
  subject: string;
  text?: string;
  html?: string;
  templateId?: string;
  templateCode?: string;
  variables?: Record<string, unknown>;
  attachments?: EmailAttachment[];
  inlineImages?: EmailInlineImage[];
  locale?: string;
  priority?: EmailPriority;
  scheduledAt?: string | Date;
  maxRetries?: number;
  metadata?: Record<string, unknown>;
}

export interface CreateEmailTemplateDTO {
  code: string;
  name: string;
  description?: string;
  defaultLocale: string;
  contentMap: Record<
    string,
    {
      subject?: string;
      title?: string;
      bodyText?: string;
      bodyHtml?: string;
    }
  >;
  variableDefinitions?: Array<{
    name: string;
    required: boolean;
    defaultValue?: string;
    description?: string;
  }>;
}

export interface EmailSendResponseDTO {
  id: string;
  messageId?: string;
  status: EmailStatus;
  recipient: string;
  subject: string;
  priority: EmailPriority;
  queued: boolean;
  scheduledAt?: Date;
  sentAt?: Date;
  createdAt: Date;
}

export interface EmailStatusResponseDTO {
  id: string;
  messageId?: string;
  status: EmailStatus;
  recipient: string;
  subject: string;
  priority: EmailPriority;
  attempts: number;
  maxRetries: number;
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  errorMessage?: string;
  history: NotificationHistoryRecord[];
  deliveryAttempts: DeliveryAttemptRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailValidationResult {
  valid: boolean;
  errors: string[];
}
