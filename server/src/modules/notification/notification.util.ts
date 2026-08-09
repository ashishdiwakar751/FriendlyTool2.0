/**
 * Phase 12.1 — Notification Foundation
 * Notification Utilities
 * Pure helper functions for string interpolation, retry backoff calculation, locale resolution, variable sanitization, and ID generation.
 */

import { DEFAULT_LOCALE, DEFAULT_RETRY_CONFIG, MAX_ATTACHMENT_SIZE_BYTES } from './notification.constants.js';
import {
  NotificationAttachment,
  NotificationChannel,
  NotificationRetryConfig,
  NotificationStatus,
  NotificationVariables,
} from './notification.types.js';

/**
 * Safely resolves nested property paths (e.g. "user.profile.name") from an object.
 */

export function getNestedProperty(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

/**
 * Interpolates mustache-style placeholders like {{variable}} or {{nested.prop}} in template string.
 */
export function renderStringTemplate(templateStr: string, variables: NotificationVariables = {}): string {
  if (!templateStr) return '';

  return templateStr.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_match, varPath: string) => {
    const value = getNestedProperty(variables as Record<string, unknown>, varPath);
    if (value === undefined || value === null) {
      return '';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  });
}

/**
 * Calculates delay in milliseconds before the next retry attempt using specified backoff strategy.
 */
export function calculateNextRetryDelay(
  attempt: number,
  retryConfig: Partial<NotificationRetryConfig> = {}
): number {
  const fullConfig: NotificationRetryConfig = {
    ...DEFAULT_RETRY_CONFIG,
    ...retryConfig,
  };

  const { retryIntervalMs, backoffMultiplier, maxIntervalMs, strategy } = fullConfig;

  if (attempt <= 1) {
    return Math.min(retryIntervalMs, maxIntervalMs);
  }

  let delay = retryIntervalMs;

  switch (strategy) {
    case 'fixed':
      delay = retryIntervalMs;
      break;
    case 'linear':
      delay = retryIntervalMs * attempt;
      break;
    case 'exponential':
    default:
      delay = retryIntervalMs * Math.pow(backoffMultiplier, attempt - 1);
      break;
  }

  return Math.min(delay, maxIntervalMs);
}

/**
 * Resolves appropriate locale from requested locale, available template locales, and fallback.
 */
export function resolveLocale(
  requestedLocale?: string,
  availableLocales: string[] = [],
  fallbackLocale: string = DEFAULT_LOCALE
): string {
  if (requestedLocale && availableLocales.includes(requestedLocale)) {
    return requestedLocale;
  }

  if (requestedLocale) {
    const languageCode = requestedLocale.split('-')[0];
    const match = availableLocales.find((l) => l.startsWith(languageCode));
    if (match) return match;
  }

  if (availableLocales.includes(fallbackLocale)) {
    return fallbackLocale;
  }

  return availableLocales[0] || fallbackLocale;
}

/**
 * Sanitizes variable payload to ensure serializable values.
 */
export function sanitizeNotificationVariables(
  variables: NotificationVariables = {}
): NotificationVariables {
  const sanitized: NotificationVariables = {};

  for (const [key, value] of Object.entries(variables)) {
    if (value === undefined) {
      continue;
    }
    if (typeof value === 'function' || typeof value === 'symbol') {
      continue;
    }
    sanitized[key] = value;
  }

  return sanitized;
}

/**
 * Formats structured notification log string for diagnostics.
 */
export function formatNotificationLog(
  notificationId: string,
  channel: NotificationChannel,
  status: NotificationStatus,
  message: string
): string {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [Notification:${notificationId}] [Channel:${channel}] [Status:${status}] ${message}`;
}

/**
 * Validates whether all attachments satisfy maximum size constraints.
 */
export function validateAttachmentSize(
  attachments: NotificationAttachment[] = [],
  maxSizeBytes: number = MAX_ATTACHMENT_SIZE_BYTES
): boolean {
  for (const attachment of attachments) {
    if (attachment.sizeBytes && attachment.sizeBytes > maxSizeBytes) {
      return false;
    }
    if (attachment.content && typeof attachment.content === 'string') {
      const byteLength = Buffer.byteLength(attachment.content, 'utf-8');
      if (byteLength > maxSizeBytes) return false;
    } else if (attachment.content && Buffer.isBuffer(attachment.content)) {
      if (attachment.content.length > maxSizeBytes) return false;
    }
  }
  return true;
}

/**
 * Generates unique notification ID.
 */
export function generateNotificationId(prefix: string = 'notif'): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return `${prefix}_${timestamp}_${random}`;
}
