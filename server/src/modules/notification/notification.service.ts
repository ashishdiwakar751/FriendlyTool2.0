/**
 * Phase 12.1 — Notification Foundation
 * Notification Service Foundation
 * High-level orchestration for Notification Foundation (templates, provider registry, queuing, delivery tracking, rate limiting, retries, localization).
 * NO provider implementations (Email, Push, In-App). ONLY reusable foundation abstractions.
 */

import { HTTP_STATUS } from '../../constants/httpStatusCodes.js';
import { ApiError } from '../../utils/ApiError.js';
import { DEFAULT_LOCALE, DEFAULT_RATE_LIMIT_POLICY, NOTIFICATION_ERROR_CODES } from './notification.constants.js';
import { NotificationFactory, notificationFactory } from './notification.factory.js';
import {
  INotificationDeliveryTracker,
  INotificationProvider,
  INotificationQueueAdapter,
  INotificationRateLimiter,
  INotificationService,
  INotificationTemplateEngine,
} from './notification.interface.js';
import {
  DeliveryAttemptRecord,
  NotificationChannel,
  NotificationPayload,
  NotificationRecord,
  NotificationStatus,
  NotificationTemplate,
  NotificationVariables,
  ProviderSendResult,
  RenderedNotification,
} from './notification.types.js';
import { NotificationValidatorUtil } from './notification-validator.util.js';
import { calculateNextRetryDelay, formatNotificationLog } from './notification.util.js';

export class NotificationService implements INotificationService {
  private static instance: NotificationService;

  private readonly factory: NotificationFactory;
  private readonly templateEngine: INotificationTemplateEngine;
  private readonly queueAdapter: INotificationQueueAdapter;
  private readonly rateLimiter: INotificationRateLimiter;
  private readonly deliveryTracker: INotificationDeliveryTracker;

  private templates: Map<string, NotificationTemplate> = new Map();

  constructor(
    factory?: NotificationFactory,
    templateEngine?: INotificationTemplateEngine,
    queueAdapter?: INotificationQueueAdapter,
    rateLimiter?: INotificationRateLimiter,
    deliveryTracker?: INotificationDeliveryTracker
  ) {
    this.factory = factory || notificationFactory;
    this.templateEngine = templateEngine || this.factory.createDefaultTemplateEngine();
    this.queueAdapter = queueAdapter || this.factory.createInMemoryQueueAdapter();
    this.rateLimiter = rateLimiter || this.factory.createInMemoryRateLimiter();
    this.deliveryTracker = deliveryTracker || this.factory.createInMemoryDeliveryTracker();
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // ==========================================
  // Template Management
  // ==========================================

  public registerTemplate(template: NotificationTemplate): void {
    const validation = NotificationValidatorUtil.validateNotificationTemplate(template);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Invalid notification template: ${validation.errors.join(', ')}`,
        { code: NOTIFICATION_ERROR_CODES.INVALID_PAYLOAD }
      );
    }

    this.templates.set(template.code, template);
    this.templates.set(template.id, template);
  }

  public getTemplate(templateIdOrCode: string): NotificationTemplate | null {
    return this.templates.get(templateIdOrCode) || null;
  }

  public listTemplates(): NotificationTemplate[] {
    const uniqueTemplates = new Set(this.templates.values());
    return Array.from(uniqueTemplates);
  }

  // ==========================================
  // Provider Registry
  // ==========================================

  public registerProvider(provider: INotificationProvider): void {
    this.factory.registerProvider(provider);
  }

  public getProvider(channel: NotificationChannel, providerName?: string): INotificationProvider | null {
    return this.factory.getProvider(channel, providerName);
  }

  public listProviders(): INotificationProvider[] {
    return this.factory.listProviders();
  }

  // ==========================================
  // Rate Limiting
  // ==========================================

  public async checkRateLimit(payload: NotificationPayload): Promise<boolean> {
    const key =
      payload.rateLimitKey ||
      `${DEFAULT_RATE_LIMIT_POLICY.keyPrefix}:${payload.channel}:${payload.recipient.userId || payload.recipient.email || payload.recipient.phone || 'anonymous'}`;

    return this.rateLimiter.isRateLimited(key, DEFAULT_RATE_LIMIT_POLICY);
  }

  // ==========================================
  // Template Rendering
  // ==========================================

  public renderNotificationTemplate(
    templateCode: string,
    locale?: string,
    variables?: NotificationVariables
  ): RenderedNotification {
    const template = this.getTemplate(templateCode);
    if (!template) {
      throw new ApiError(
        HTTP_STATUS.NOT_FOUND,
        `Notification template '${templateCode}' not found.`,
        { code: NOTIFICATION_ERROR_CODES.TEMPLATE_NOT_FOUND }
      );
    }

    const varValidation = this.templateEngine.validateVariables(template, variables);
    if (!varValidation.valid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Missing required variables for template '${templateCode}': ${varValidation.missingVariables.join(', ')}`,
        { code: NOTIFICATION_ERROR_CODES.INVALID_VARIABLES }
      );
    }

    return this.templateEngine.renderLocalized(template, locale || template.defaultLocale, variables);
  }

  // ==========================================
  // Synchronous Immediate Notification Sending
  // ==========================================

  public async sendNotification(payload: NotificationPayload): Promise<ProviderSendResult> {
    const validation = NotificationValidatorUtil.validateNotificationPayload(payload);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Invalid notification payload: ${validation.errors.join(', ')}`,
        { code: NOTIFICATION_ERROR_CODES.INVALID_PAYLOAD }
      );
    }

    const isLimited = await this.checkRateLimit(payload);
    if (isLimited) {
      throw new ApiError(
        HTTP_STATUS.TOO_MANY_REQUESTS,
        'Notification rate limit exceeded for recipient/channel.',
        { code: NOTIFICATION_ERROR_CODES.RATE_LIMIT_EXCEEDED }
      );
    }

    // Prepare full payload with rendered contents if template code is provided
    let processedPayload = { ...payload };
    if (payload.templateCode || payload.templateId) {
      const templateIdentifier = payload.templateCode || payload.templateId;
      if (templateIdentifier) {
        const rendered = this.renderNotificationTemplate(
          templateIdentifier,
          payload.locale || DEFAULT_LOCALE,
          payload.variables
        );
        processedPayload = {
          ...processedPayload,
          subject: payload.subject || rendered.subject,
          title: payload.title || rendered.title,
          body: payload.body || rendered.bodyHtml || rendered.bodyText,
        };
      }
    }

    const notificationRecord = this.factory.createNotificationRecord(processedPayload);
    await this.deliveryTracker.saveRecord(notificationRecord);

    return this.executeProviderSend(notificationRecord);
  }

  // ==========================================
  // Asynchronous Enqueueing
  // ==========================================

  public async enqueueNotification(payload: NotificationPayload): Promise<string> {
    const validation = NotificationValidatorUtil.validateNotificationPayload(payload);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Invalid notification payload: ${validation.errors.join(', ')}`,
        { code: NOTIFICATION_ERROR_CODES.INVALID_PAYLOAD }
      );
    }

    const notificationRecord = this.factory.createNotificationRecord(payload);
    notificationRecord.status = 'queued';
    await this.deliveryTracker.saveRecord(notificationRecord);

    const delayMs = payload.schedule?.delayMs;
    await this.queueAdapter.enqueue(notificationRecord.id, payload, delayMs);

    return notificationRecord.id;
  }

  // ==========================================
  // Queue Job Worker Execution
  // ==========================================

  public async processNotificationJob(
    notificationId: string,
    payload: NotificationPayload
  ): Promise<ProviderSendResult> {
    let record = await this.deliveryTracker.getRecord(notificationId);

    if (!record) {
      record = this.factory.createNotificationRecord(payload, notificationId);
      await this.deliveryTracker.saveRecord(record);
    }

    return this.executeProviderSend(record);
  }

  // ==========================================
  // Delivery History & Metrics
  // ==========================================

  public async getDeliveryHistory(notificationId: string): Promise<DeliveryAttemptRecord[]> {
    return this.deliveryTracker.getDeliveryHistory(notificationId);
  }

  public getMetrics(): { registeredProvidersCount: number; registeredTemplatesCount: number } {
    return {
      registeredProvidersCount: this.listProviders().length,
      registeredTemplatesCount: this.listTemplates().length,
    };
  }

  // ==========================================
  // Private Helper: Execute Provider Send with Retries & Tracking
  // ==========================================

  private async executeProviderSend(record: NotificationRecord): Promise<ProviderSendResult> {
    const provider = this.getProvider(record.payload.channel);

    if (!provider) {
      const errorMsg = `No provider registered for channel '${record.payload.channel}'.`;
      const attemptRecord: DeliveryAttemptRecord = {
        attemptNumber: record.currentAttempt + 1,
        timestamp: new Date(),
        providerName: 'unknown',
        status: 'failed',
        error: errorMsg,
      };

      await this.deliveryTracker.recordAttempt(record.id, attemptRecord);

      return {
        success: false,
        status: 'failed',
        error: errorMsg,
        retryable: false,
      };
    }

    const attemptNumber = record.currentAttempt + 1;
    const startTime = Date.now();

    try {
      await this.deliveryTracker.updateStatus(record.id, 'sending');

      const result = await provider.send(record.payload);
      const responseTimeMs = Date.now() - startTime;

      const attemptRecord: DeliveryAttemptRecord = {
        attemptNumber,
        timestamp: new Date(),
        providerName: provider.providerName,
        status: result.success ? 'delivered' : 'failed',
        providerMessageId: result.providerMessageId,
        error: result.error,
        responseTimeMs,
      };

      await this.deliveryTracker.recordAttempt(record.id, attemptRecord);

      // Handle retry logic if failed and retryable
      if (!result.success && result.retryable) {
        const retryConfig = record.payload.retry;
        const maxAttempts = retryConfig?.maxAttempts ?? 3;

        if (attemptNumber < maxAttempts) {
          const delay = calculateNextRetryDelay(attemptNumber, retryConfig);
          await this.deliveryTracker.updateStatus(record.id, 'retrying', { nextRetryDelayMs: delay });
        }
      }

      return result;
    } catch (err: unknown) {
      const responseTimeMs = Date.now() - startTime;
      const errorMessage = err instanceof Error ? err.message : 'Unknown provider error occurred.';

      const attemptRecord: DeliveryAttemptRecord = {
        attemptNumber,
        timestamp: new Date(),
        providerName: provider.providerName,
        status: 'failed',
        error: errorMessage,
        responseTimeMs,
      };

      await this.deliveryTracker.recordAttempt(record.id, attemptRecord);

      formatNotificationLog(record.id, record.payload.channel, 'failed', errorMessage);

      return {
        success: false,
        status: 'failed',
        error: errorMessage,
        retryable: true,
      };
    }
  }
}

export const notificationService = NotificationService.getInstance();
