/**
 * Phase 12.1 — Notification Foundation
 * Notification Constants & Configuration Defaults
 */

import {
  NotificationChannel,
  NotificationPriority,
  NotificationRateLimitPolicy,
  NotificationRetryConfig,
  NotificationStatus,
  NotificationType,
} from './notification.types.js';

export const NOTIFICATION_CHANNELS: readonly NotificationChannel[] = [
  'email',
  'push',
  'in_app',
  'sms',
  'webhook',
] as const;

export const NOTIFICATION_TYPES: readonly NotificationType[] = [
  'system',
  'transactional',
  'promotional',
  'security',
  'lifecycle',
  'alert',
] as const;

export const NOTIFICATION_PRIORITIES: readonly NotificationPriority[] = [
  'low',
  'normal',
  'high',
  'urgent',
  'critical',
] as const;

export const NOTIFICATION_STATUSES: readonly NotificationStatus[] = [
  'pending',
  'queued',
  'sending',
  'delivered',
  'failed',
  'retrying',
  'cancelled',
  'read',
  'unread',
] as const;

export const DEFAULT_RETRY_CONFIG: Readonly<NotificationRetryConfig> = {
  maxAttempts: 3,
  retryIntervalMs: 1000,
  backoffMultiplier: 2,
  maxIntervalMs: 30000,
  strategy: 'exponential',
} as const;

export const DEFAULT_RATE_LIMIT_POLICY: Readonly<NotificationRateLimitPolicy> = {
  windowMs: 60000, // 1 minute
  maxRequests: 60,
  keyPrefix: 'notif_rl',
  enforcePerUser: true,
  enforcePerChannel: false,
} as const;

export const DEFAULT_LOCALE = 'en-US';

export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const NOTIFICATION_ERROR_CODES = {
  TEMPLATE_NOT_FOUND: 'NOTIFICATION_TEMPLATE_NOT_FOUND',
  INVALID_PAYLOAD: 'NOTIFICATION_INVALID_PAYLOAD',
  INVALID_VARIABLES: 'NOTIFICATION_INVALID_VARIABLES',
  CHANNEL_NOT_SUPPORTED: 'NOTIFICATION_CHANNEL_NOT_SUPPORTED',
  PROVIDER_NOT_FOUND: 'NOTIFICATION_PROVIDER_NOT_FOUND',
  RATE_LIMIT_EXCEEDED: 'NOTIFICATION_RATE_LIMIT_EXCEEDED',
  ATTACHMENT_TOO_LARGE: 'NOTIFICATION_ATTACHMENT_TOO_LARGE',
  RECIPIENT_MISSING: 'NOTIFICATION_RECIPIENT_MISSING',
  RETRY_EXHAUSTED: 'NOTIFICATION_RETRY_EXHAUSTED',
  RENDER_ERROR: 'NOTIFICATION_RENDER_ERROR',
} as const;
