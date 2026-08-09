/**
 * Phase 12.1 — Notification Foundation
 * Notification Factory & In-Memory Component Adapters
 * Factory for creating notification instances, provider registry, template engine, queue adapter, rate limiter, and delivery tracker.
 */

import { DEFAULT_LOCALE, DEFAULT_RETRY_CONFIG } from './notification.constants.js';
import {
  IDeliveryTrackerAdapter,
  INotificationDeliveryTracker,
  INotificationProvider,
  INotificationQueueAdapter,
  INotificationRateLimiter,
  INotificationTemplateEngine,
} from './notification.interface.js';
import {
  DeliveryAttemptRecord,
  NotificationChannel,
  NotificationPayload,
  NotificationPriority,
  NotificationRateLimitPolicy,
  NotificationRecord,
  NotificationStatus,
  NotificationTemplate,
  NotificationVariables,
  ProviderHealthResult,
  ProviderSendResult,
  RenderedNotification,
} from './notification.types.js';
import {
  generateNotificationId,
  renderStringTemplate,
  resolveLocale,
  sanitizeNotificationVariables,
} from './notification.util.js';

// ==========================================
// In-Memory Component Implementations
// ==========================================

export class InMemoryNotificationTemplateEngine implements INotificationTemplateEngine {
  public render(templateContent: string, variables?: NotificationVariables): string {
    return renderStringTemplate(templateContent, sanitizeNotificationVariables(variables));
  }

  public renderLocalized(
    template: NotificationTemplate,
    locale?: string,
    variables?: NotificationVariables
  ): RenderedNotification {
    const availableLocales = Object.keys(template.contentMap);
    const resolvedLocale = resolveLocale(locale, availableLocales, template.defaultLocale);
    const content = template.contentMap[resolvedLocale] || template.contentMap[template.defaultLocale];

    const sanitizedVars = sanitizeNotificationVariables(variables);

    return {
      locale: resolvedLocale,
      subject: content?.subject ? this.render(content.subject, sanitizedVars) : undefined,
      title: content?.title ? this.render(content.title, sanitizedVars) : undefined,
      bodyText: content?.bodyText ? this.render(content.bodyText, sanitizedVars) : undefined,
      bodyHtml: content?.bodyHtml ? this.render(content.bodyHtml, sanitizedVars) : undefined,
    };
  }

  public extractVariableNames(templateContent: string): string[] {
    if (!templateContent) return [];
    const matches = templateContent.matchAll(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g);
    const variables = new Set<string>();
    for (const match of matches) {
      if (match[1]) variables.add(match[1]);
    }
    return Array.from(variables);
  }

  public validateVariables(
    template: NotificationTemplate,
    variables?: NotificationVariables
  ): { valid: boolean; missingVariables: string[] } {
    const missingVariables: string[] = [];

    if (!template.variableDefinitions || template.variableDefinitions.length === 0) {
      return { valid: true, missingVariables: [] };
    }

    const providedVars = variables || {};

    for (const def of template.variableDefinitions) {
      if (def.required) {
        const value = providedVars[def.name];
        if (value === undefined || value === null) {
          missingVariables.push(def.name);
        }
      }
    }

    return { valid: missingVariables.length === 0, missingVariables };
  }
}

export class InMemoryNotificationQueueAdapter implements INotificationQueueAdapter {
  private queue: Array<{ notificationId: string; payload: NotificationPayload; delayedUntil?: number }> = [];

  public async enqueue(
    notificationId: string,
    payload: NotificationPayload,
    delayMs?: number
  ): Promise<string> {
    const delayedUntil = delayMs && delayMs > 0 ? Date.now() + delayMs : undefined;
    this.queue.push({ notificationId, payload, delayedUntil });
    return notificationId;
  }

  public async dequeue(): Promise<{ notificationId: string; payload: NotificationPayload } | null> {
    const now = Date.now();
    const readyIndex = this.queue.findIndex((item) => !item.delayedUntil || item.delayedUntil <= now);

    if (readyIndex === -1) return null;

    const [item] = this.queue.splice(readyIndex, 1);
    return item ? { notificationId: item.notificationId, payload: item.payload } : null;
  }

  public async processQueue(
    handler: (notificationId: string, payload: NotificationPayload) => Promise<boolean>
  ): Promise<void> {
    let item = await this.dequeue();
    while (item) {
      await handler(item.notificationId, item.payload);
      item = await this.dequeue();
    }
  }

  public async getQueueSize(): Promise<number> {
    return this.queue.length;
  }
}

export class InMemoryNotificationRateLimiter implements INotificationRateLimiter {
  private usageMap: Map<string, number[]> = new Map();

  public async isRateLimited(key: string, policy: NotificationRateLimitPolicy): Promise<boolean> {
    const now = Date.now();
    const timestamps = this.usageMap.get(key) || [];
    const validTimestamps = timestamps.filter((ts) => now - ts < policy.windowMs);

    return validTimestamps.length >= policy.maxRequests;
  }

  public async recordUsage(key: string, windowMs: number): Promise<number> {
    const now = Date.now();
    const timestamps = this.usageMap.get(key) || [];
    const validTimestamps = timestamps.filter((ts) => now - ts < windowMs);

    validTimestamps.push(now);
    this.usageMap.set(key, validTimestamps);
    return validTimestamps.length;
  }

  public async resetLimit(key: string): Promise<void> {
    this.usageMap.delete(key);
  }
}

export class InMemoryNotificationDeliveryTracker implements INotificationDeliveryTracker {
  private records: Map<string, NotificationRecord> = new Map();

  public async recordAttempt(notificationId: string, attempt: DeliveryAttemptRecord): Promise<void> {
    const record = this.records.get(notificationId);
    if (record) {
      record.deliveryAttempts.push(attempt);
      record.currentAttempt = attempt.attemptNumber;
      record.status = attempt.status;
      record.updatedAt = new Date();
      if (attempt.status === 'delivered') record.deliveredAt = attempt.timestamp;
      if (attempt.status === 'failed') record.failedAt = attempt.timestamp;
      if (attempt.status === 'sending') record.sentAt = attempt.timestamp;
    }
  }

  public async updateStatus(
    notificationId: string,
    status: NotificationStatus,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    const record = this.records.get(notificationId);
    if (record) {
      record.status = status;
      record.updatedAt = new Date();
      if (metadata) {
        record.payload.metadata = { ...record.payload.metadata, ...metadata };
      }
    }
  }

  public async getDeliveryHistory(notificationId: string): Promise<DeliveryAttemptRecord[]> {
    const record = this.records.get(notificationId);
    return record ? record.deliveryAttempts : [];
  }

  public async getRecord(notificationId: string): Promise<NotificationRecord | null> {
    return this.records.get(notificationId) || null;
  }

  public async saveRecord(record: NotificationRecord): Promise<void> {
    this.records.set(record.id, record);
  }
}

// ==========================================
// Notification Factory
// ==========================================

export class NotificationFactory {
  private providers: Map<string, INotificationProvider> = new Map();

  public registerProvider(provider: INotificationProvider): void {
    const key = `${provider.channel}:${provider.providerName.toLowerCase()}`;
    this.providers.set(key, provider);
  }

  public getProvider(channel: NotificationChannel, providerName?: string): INotificationProvider | null {
    if (providerName) {
      const key = `${channel}:${providerName.toLowerCase()}`;
      return this.providers.get(key) || null;
    }

    for (const [key, provider] of this.providers.entries()) {
      if (key.startsWith(`${channel}:`)) {
        return provider;
      }
    }

    return null;
  }

  public listProviders(): INotificationProvider[] {
    return Array.from(this.providers.values());
  }

  public createDefaultTemplateEngine(): INotificationTemplateEngine {
    return new InMemoryNotificationTemplateEngine();
  }

  public createInMemoryQueueAdapter(): INotificationQueueAdapter {
    return new InMemoryNotificationQueueAdapter();
  }

  public createInMemoryRateLimiter(): INotificationRateLimiter {
    return new InMemoryNotificationRateLimiter();
  }

  public createInMemoryDeliveryTracker(): INotificationDeliveryTracker {
    return new InMemoryNotificationDeliveryTracker();
  }

  public createNotificationPayload(input: Partial<NotificationPayload>): NotificationPayload {
    return {
      id: input.id || generateNotificationId(),
      channel: input.channel || 'email',
      type: input.type || 'system',
      priority: input.priority || 'normal',
      recipient: input.recipient || {},
      templateId: input.templateId,
      templateCode: input.templateCode,
      subject: input.subject,
      title: input.title,
      body: input.body,
      variables: input.variables || {},
      attachments: input.attachments || [],
      locale: input.locale || DEFAULT_LOCALE,
      schedule: input.schedule,
      retry: input.retry || { ...DEFAULT_RETRY_CONFIG },
      rateLimitKey: input.rateLimitKey,
      metadata: input.metadata || {},
    };
  }

  public createNotificationRecord(payload: NotificationPayload, id?: string): NotificationRecord {
    const notificationId = id || payload.id || generateNotificationId();
    const now = new Date();

    let scheduledAt: Date | undefined;
    if (payload.schedule?.scheduleAt) {
      scheduledAt = new Date(payload.schedule.scheduleAt);
    } else if (payload.schedule?.delayMs) {
      scheduledAt = new Date(now.getTime() + payload.schedule.delayMs);
    }

    return {
      id: notificationId,
      payload,
      status: scheduledAt ? 'pending' : 'pending',
      currentAttempt: 0,
      deliveryAttempts: [],
      scheduledAt,
      createdAt: now,
      updatedAt: now,
    };
  }
}

export const notificationFactory = new NotificationFactory();
