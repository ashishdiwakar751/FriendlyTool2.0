/**
 * Phase 12.1 — Notification Foundation
 * Notification Interfaces & Abstractions
 * Pure contracts for provider registry, template engine, queue adapter, rate limiter, delivery tracking, and service foundation.
 */

import {
  DeliveryAttemptRecord,
  NotificationChannel,
  NotificationPayload,
  NotificationRateLimitPolicy,
  NotificationRecord,
  NotificationStatus,
  NotificationTemplate,
  NotificationVariables,
  ProviderHealthResult,
  ProviderSendResult,
  RenderedNotification,
} from './notification.types.js';

/**
 * Provider Abstraction Contract
 * Must be implemented by specific provider adapters (e.g. SMTP, SendGrid, FCM, Twilio, Webhook).
 */
export interface INotificationProvider {
  readonly providerName: string;
  readonly channel: NotificationChannel;
  send(payload: NotificationPayload): Promise<ProviderSendResult>;
  healthCheck(): Promise<ProviderHealthResult>;
  validateConfig?(config: Record<string, unknown>): boolean;
}

/**
 * Template Engine Abstraction Contract
 */
export interface INotificationTemplateEngine {
  render(templateContent: string, variables?: NotificationVariables): string;
  renderLocalized(
    template: NotificationTemplate,
    locale?: string,
    variables?: NotificationVariables
  ): RenderedNotification;
  extractVariableNames(templateContent: string): string[];
  validateVariables(
    template: NotificationTemplate,
    variables?: NotificationVariables
  ): { valid: boolean; missingVariables: string[] };
}

/**
 * Queue Engine Abstraction Contract
 */
export interface INotificationQueueAdapter {
  enqueue(notificationId: string, payload: NotificationPayload, delayMs?: number): Promise<string>;
  dequeue(): Promise<{ notificationId: string; payload: NotificationPayload } | null>;
  processQueue(
    handler: (notificationId: string, payload: NotificationPayload) => Promise<boolean>
  ): Promise<void>;
  getQueueSize(): Promise<number>;
}

/**
 * Rate Limiter Abstraction Contract
 */
export interface INotificationRateLimiter {
  isRateLimited(key: string, policy: NotificationRateLimitPolicy): Promise<boolean>;
  recordUsage(key: string, windowMs: number): Promise<number>;
  resetLimit(key: string): Promise<void>;
}

/**
 * Delivery Tracker Abstraction Contract
 */
export interface INotificationDeliveryTracker {
  recordAttempt(notificationId: string, attempt: DeliveryAttemptRecord): Promise<void>;
  updateStatus(
    notificationId: string,
    status: NotificationStatus,
    metadata?: Record<string, unknown>
  ): Promise<void>;
  getDeliveryHistory(notificationId: string): Promise<DeliveryAttemptRecord[]>;
  getRecord(notificationId: string): Promise<NotificationRecord | null>;
  saveRecord(record: NotificationRecord): Promise<void>;
}

/**
 * Notification Foundation Service Contract
 */
export interface INotificationService {
  registerTemplate(template: NotificationTemplate): void;
  getTemplate(templateIdOrCode: string): NotificationTemplate | null;
  listTemplates(): NotificationTemplate[];
  registerProvider(provider: INotificationProvider): void;
  getProvider(channel: NotificationChannel, providerName?: string): INotificationProvider | null;
  listProviders(): INotificationProvider[];
  sendNotification(payload: NotificationPayload): Promise<ProviderSendResult>;
  enqueueNotification(payload: NotificationPayload): Promise<string>;
  processNotificationJob(
    notificationId: string,
    payload: NotificationPayload
  ): Promise<ProviderSendResult>;
  renderNotificationTemplate(
    templateCode: string,
    locale?: string,
    variables?: NotificationVariables
  ): RenderedNotification;
  checkRateLimit(payload: NotificationPayload): Promise<boolean>;
  getDeliveryHistory(notificationId: string): Promise<DeliveryAttemptRecord[]>;
  getMetrics(): { registeredProvidersCount: number; registeredTemplatesCount: number };
}
