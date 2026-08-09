/**
 * Phase 12.1 — Notification Foundation
 * Notification Types, Enums & Domain Models
 * Pure TypeScript types and abstractions for reusable Notification Foundation.
 */

// ==========================================
// Core Enums & Base Types
// ==========================================

export type NotificationChannel = 'email' | 'push' | 'in_app' | 'sms' | 'webhook';

export type NotificationType =
  | 'system'
  | 'transactional'
  | 'promotional'
  | 'security'
  | 'lifecycle'
  | 'alert';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent' | 'critical';

export type NotificationStatus =
  | 'pending'
  | 'queued'
  | 'sending'
  | 'delivered'
  | 'failed'
  | 'retrying'
  | 'cancelled'
  | 'read'
  | 'unread';

export type RetryBackoffStrategy = 'fixed' | 'linear' | 'exponential';

export type AttachmentDisposition = 'inline' | 'attachment';

// ==========================================
// Recipient & Attachment Models
// ==========================================

export interface NotificationAttachment {
  id: string;
  filename: string;
  content?: string | Buffer;
  url?: string;
  mimeType: string;
  sizeBytes?: number;
  disposition?: AttachmentDisposition;
  contentId?: string;
}

export interface NotificationRecipient {
  userId?: string;
  email?: string;
  phone?: string;
  pushToken?: string;
  deviceId?: string;
  webhookUrl?: string;
  locale?: string;
  metadata?: Record<string, unknown>;
}

// ==========================================
// Variables & Template Models
// ==========================================

export type NotificationVariableValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Record<string, unknown>
  | Array<unknown>;

export type NotificationVariables = Record<string, NotificationVariableValue>;

export interface LocalizedContent {
  locale: string;
  subject?: string;
  title?: string;
  bodyText?: string;
  bodyHtml?: string;
  bodyMarkdown?: string;
}

export interface TemplateVariableDefinition {
  name: string;
  required: boolean;
  defaultValue?: string;
  description?: string;
}

export interface NotificationTemplate {
  id: string;
  code: string;
  name: string;
  description?: string;
  defaultLocale: string;
  defaultPriority: NotificationPriority;
  supportedChannels: NotificationChannel[];
  variableDefinitions?: TemplateVariableDefinition[];
  contentMap: Record<string, LocalizedContent>;
  isActive: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface RenderedNotification {
  subject?: string;
  title?: string;
  bodyText?: string;
  bodyHtml?: string;
  locale: string;
}

// ==========================================
// Retries, Scheduling & Rate Limiting
// ==========================================

export interface NotificationRetryConfig {
  maxAttempts: number;
  retryIntervalMs: number;
  backoffMultiplier: number;
  maxIntervalMs: number;
  strategy: RetryBackoffStrategy;
}

export interface NotificationScheduleConfig {
  scheduleAt?: Date | string;
  delayMs?: number;
  cronExpression?: string;
  timezone?: string;
}

export interface NotificationRateLimitPolicy {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
  enforcePerUser?: boolean;
  enforcePerChannel?: boolean;
}

// ==========================================
// Notification Payload & Records
// ==========================================

export interface NotificationPayload {
  id?: string;
  templateId?: string;
  templateCode?: string;
  channel: NotificationChannel;
  type: NotificationType;
  priority?: NotificationPriority;
  recipient: NotificationRecipient;
  subject?: string;
  title?: string;
  body?: string;
  variables?: NotificationVariables;
  attachments?: NotificationAttachment[];
  locale?: string;
  schedule?: NotificationScheduleConfig;
  retry?: NotificationRetryConfig;
  rateLimitKey?: string;
  metadata?: Record<string, unknown>;
}

export interface DeliveryAttemptRecord {
  attemptNumber: number;
  timestamp: Date;
  providerName: string;
  status: NotificationStatus;
  providerMessageId?: string;
  error?: string;
  responseTimeMs?: number;
}

export interface NotificationRecord {
  id: string;
  payload: NotificationPayload;
  status: NotificationStatus;
  currentAttempt: number;
  deliveryAttempts: DeliveryAttemptRecord[];
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
  failedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ==========================================
// Provider & Queue Results
// ==========================================

export interface ProviderSendResult {
  success: boolean;
  providerMessageId?: string;
  status: NotificationStatus;
  error?: string;
  metadata?: Record<string, unknown>;
  retryable?: boolean;
}

export interface ProviderHealthResult {
  healthy: boolean;
  providerName: string;
  channel: NotificationChannel;
  latencyMs?: number;
  details?: Record<string, unknown>;
  error?: string;
}

export interface QueueJobResult {
  jobId: string;
  notificationId: string;
  status: NotificationStatus;
  enqueuedAt: Date;
  processedAt?: Date;
  error?: string;
}
