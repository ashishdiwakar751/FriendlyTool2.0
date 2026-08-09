/**
 * Phase 12.1 — Notification Foundation
 * Notification Validator Utility
 * Provides validation routines for payloads, templates, recipients, retries, and schedule configurations.
 */

import { NOTIFICATION_CHANNELS, NOTIFICATION_TYPES } from './notification.constants.js';
import {
  NotificationChannel,
  NotificationPayload,
  NotificationRecipient,
  NotificationRetryConfig,
  NotificationScheduleConfig,
  NotificationTemplate,
} from './notification.types.js';
import { validateAttachmentSize } from './notification.util.js';

export class NotificationValidatorUtil {
  /**
   * Validates a NotificationPayload object.
   */
  public static validateNotificationPayload(payload: unknown): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!payload || typeof payload !== 'object') {
      return { isValid: false, errors: ['Payload must be a non-null object.'] };
    }

    const p = payload as Partial<NotificationPayload>;

    if (!p.channel || !NOTIFICATION_CHANNELS.includes(p.channel as NotificationChannel)) {
      errors.push(`Invalid or missing channel. Allowed channels: ${NOTIFICATION_CHANNELS.join(', ')}`);
    }

    if (!p.type || !NOTIFICATION_TYPES.includes(p.type)) {
      errors.push(`Invalid or missing type. Allowed types: ${NOTIFICATION_TYPES.join(', ')}`);
    }

    if (!p.recipient || typeof p.recipient !== 'object') {
      errors.push('Recipient details are required.');
    } else if (p.channel) {
      const recipientValidation = this.validateChannelRecipient(
        p.channel as NotificationChannel,
        p.recipient as NotificationRecipient
      );
      if (!recipientValidation.isValid) {
        errors.push(...recipientValidation.errors);
      }
    }

    if (!p.templateId && !p.templateCode && !p.body && !p.subject && !p.title) {
      errors.push('Either a templateId, templateCode, or explicit body/subject/title must be provided.');
    }

    if (p.attachments && Array.isArray(p.attachments)) {
      if (!validateAttachmentSize(p.attachments)) {
        errors.push('One or more attachments exceed the maximum allowed size limit.');
      }
    }

    if (p.retry) {
      const retryVal = this.validateRetryConfig(p.retry);
      if (!retryVal.isValid) {
        errors.push(...retryVal.errors);
      }
    }

    if (p.schedule) {
      const scheduleVal = this.validateScheduleConfig(p.schedule);
      if (!scheduleVal.isValid) {
        errors.push(...scheduleVal.errors);
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validates channel-specific recipient information.
   */
  public static validateChannelRecipient(
    channel: NotificationChannel,
    recipient: NotificationRecipient
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!recipient) {
      return { isValid: false, errors: ['Recipient is required.'] };
    }

    switch (channel) {
      case 'email':
        if (!recipient.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.email)) {
          errors.push('Valid email address is required for email notifications.');
        }
        break;
      case 'push':
        if (!recipient.pushToken && !recipient.deviceId && !recipient.userId) {
          errors.push('pushToken, deviceId, or userId is required for push notifications.');
        }
        break;
      case 'in_app':
        if (!recipient.userId) {
          errors.push('userId is required for in-app notifications.');
        }
        break;
      case 'sms':
        if (!recipient.phone || !/^\+?[1-9]\d{1,14}$/.test(recipient.phone.replace(/[\s()-]/g, ''))) {
          errors.push('Valid phone number (E.164 format) is required for SMS notifications.');
        }
        break;
      case 'webhook':
        if (!recipient.webhookUrl || !/^https?:\/\/.+/.test(recipient.webhookUrl)) {
          errors.push('Valid webhookUrl (HTTP/HTTPS) is required for webhook notifications.');
        }
        break;
      default:
        errors.push(`Unsupported channel: ${channel}`);
        break;
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validates a NotificationTemplate object.
   */
  public static validateNotificationTemplate(template: unknown): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!template || typeof template !== 'object') {
      return { isValid: false, errors: ['Template must be a non-null object.'] };
    }

    const t = template as Partial<NotificationTemplate>;

    if (!t.code || typeof t.code !== 'string') {
      errors.push('Template code string is required.');
    }

    if (!t.name || typeof t.name !== 'string') {
      errors.push('Template name string is required.');
    }

    if (!t.defaultLocale || typeof t.defaultLocale !== 'string') {
      errors.push('Template defaultLocale is required.');
    }

    if (!t.supportedChannels || !Array.isArray(t.supportedChannels) || t.supportedChannels.length === 0) {
      errors.push('At least one supported channel must be specified for template.');
    }

    if (!t.contentMap || typeof t.contentMap !== 'object' || Object.keys(t.contentMap).length === 0) {
      errors.push('Template contentMap must contain localized content entries.');
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validates NotificationRetryConfig.
   */
  public static validateRetryConfig(config: unknown): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config || typeof config !== 'object') {
      return { isValid: false, errors: ['Retry config must be an object.'] };
    }

    const r = config as Partial<NotificationRetryConfig>;

    if (r.maxAttempts !== undefined && (typeof r.maxAttempts !== 'number' || r.maxAttempts < 0)) {
      errors.push('maxAttempts must be a non-negative number.');
    }

    if (r.retryIntervalMs !== undefined && (typeof r.retryIntervalMs !== 'number' || r.retryIntervalMs < 0)) {
      errors.push('retryIntervalMs must be a non-negative number.');
    }

    if (
      r.backoffMultiplier !== undefined &&
      (typeof r.backoffMultiplier !== 'number' || r.backoffMultiplier < 1)
    ) {
      errors.push('backoffMultiplier must be a number greater than or equal to 1.');
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validates NotificationScheduleConfig.
   */
  public static validateScheduleConfig(config: unknown): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config || typeof config !== 'object') {
      return { isValid: false, errors: ['Schedule config must be an object.'] };
    }

    const s = config as Partial<NotificationScheduleConfig>;

    if (s.delayMs !== undefined && (typeof s.delayMs !== 'number' || s.delayMs < 0)) {
      errors.push('delayMs must be a non-negative number.');
    }

    if (s.scheduleAt) {
      const date = new Date(s.scheduleAt);
      if (isNaN(date.getTime())) {
        errors.push('scheduleAt must be a valid date or ISO string.');
      }
    }

    return { isValid: errors.length === 0, errors };
  }
}
