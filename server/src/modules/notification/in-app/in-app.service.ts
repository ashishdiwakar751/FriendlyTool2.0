/**
 * Phase 12.4 — In-App Notifications
 * In-App Service
 * Business Logic ONLY for In-App Notifications.
 * Reuses Notification Foundation, Queue Engine, History Engine, and Delivery Tracker.
 */

import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { notificationService } from '../notification.service.js';
import type { IInAppRepository, IInAppService } from './in-app.interface.js';
import { defaultInAppRepository, InAppRepository } from './in-app.repository.js';
import type {
  InAppCategory,
  InAppFilterDTO,
  InAppListResponseDTO,
  InAppNotification,
  InAppPriority,
  InAppResponseDTO,
  InAppValidationResult,
  SendInAppDTO,
} from './in-app.types.js';

const VALID_CATEGORIES: InAppCategory[] = [
  'user',
  'broadcast',
  'system',
  'tool_completion',
  'billing',
  'security',
];

const VALID_PRIORITIES: InAppPriority[] = ['low', 'normal', 'high', 'urgent'];

export class InAppService implements IInAppService {
  private readonly repository: IInAppRepository;

  constructor(repository: IInAppRepository = defaultInAppRepository) {
    this.repository = repository;
  }

  // ==========================================
  // Validation Helpers
  // ==========================================

  public validateSendPayload(dto: SendInAppDTO): InAppValidationResult {
    const errors: string[] = [];

    if (!dto.isBroadcast && (!dto.recipientId || dto.recipientId.trim() === '')) {
      errors.push('Recipient ID is required for targeted in-app notifications.');
    }

    if (!dto.category || !VALID_CATEGORIES.includes(dto.category)) {
      errors.push(
        `Invalid category '${dto.category}'. Allowed categories: ${VALID_CATEGORIES.join(', ')}.`
      );
    }

    if (dto.priority && !VALID_PRIORITIES.includes(dto.priority)) {
      errors.push(
        `Invalid priority '${dto.priority}'. Allowed priorities: ${VALID_PRIORITIES.join(', ')}.`
      );
    }

    if (!dto.title || dto.title.trim() === '') {
      errors.push('Notification title cannot be empty.');
    }

    if (!dto.body || dto.body.trim() === '') {
      errors.push('Notification body cannot be empty.');
    }

    if (dto.ttlSeconds !== undefined && dto.ttlSeconds <= 0) {
      errors.push('TTL (ttlSeconds) must be a positive number of seconds.');
    }

    if (dto.expiresAt) {
      const expDate = new Date(dto.expiresAt);
      if (isNaN(expDate.getTime()) || expDate <= new Date()) {
        errors.push('expiresAt must be a valid future timestamp.');
      }
    }

    return { valid: errors.length === 0, errors };
  }

  public validateFilterDTO(filter: InAppFilterDTO): InAppValidationResult {
    const errors: string[] = [];

    if (filter.category && !VALID_CATEGORIES.includes(filter.category)) {
      errors.push(`Invalid filter category '${filter.category}'.`);
    }

    if (filter.priority && !VALID_PRIORITIES.includes(filter.priority)) {
      errors.push(`Invalid filter priority '${filter.priority}'.`);
    }

    if (filter.page !== undefined && filter.page < 1) {
      errors.push('Page parameter must be greater than or equal to 1.');
    }

    if (filter.limit !== undefined && (filter.limit < 1 || filter.limit > 100)) {
      errors.push('Limit parameter must be between 1 and 100.');
    }

    return { valid: errors.length === 0, errors };
  }

  // ==========================================
  // Core Business Methods
  // ==========================================

  public async sendNotification(dto: SendInAppDTO): Promise<InAppResponseDTO> {
    const validation = this.validateSendPayload(dto);
    if (!validation.valid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(', ')}`
      );
    }

    // Determine target recipient
    const recipientId = dto.isBroadcast ? 'BROADCAST' : (dto.recipientId as string);

    // Calculate expiry timestamp if ttlSeconds or expiresAt is provided
    let expiresAt: Date | undefined;
    if (dto.expiresAt) {
      expiresAt = new Date(dto.expiresAt);
    } else if (dto.ttlSeconds) {
      expiresAt = new Date(Date.now() + dto.ttlSeconds * 1000);
    }

    // Parse scheduled date
    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : undefined;
    const isQueued = dto.queued ?? false;

    // Create Notification Record in Repository
    const createdNotification = await this.repository.createNotification({
      recipientId,
      category: dto.category,
      priority: dto.priority || 'normal',
      title: dto.title.trim(),
      body: dto.body.trim(),
      dataPayload: dto.dataPayload || {},
      actionUrl: dto.actionUrl,
      locale: dto.locale || 'en',
      scheduledAt,
      expiresAt,
      deliveryStatus: isQueued ? 'queued' : 'delivered',
      attempts: isQueued ? 0 : 1,
      maxRetries: dto.maxRetries ?? 3,
      metadata: dto.metadata || {},
    });

    const startTime = Date.now();

    // Record creation history
    await this.repository.createHistoryRecord({
      notificationId: createdNotification.id,
      event: isQueued ? 'queued' : 'delivered',
      details: {
        recipientId,
        category: dto.category,
        isBroadcast: dto.isBroadcast ?? false,
      },
    });

    // Record delivery attempt
    await this.repository.createDeliveryAttempt({
      notificationId: createdNotification.id,
      attemptNumber: 1,
      status: 'success',
      response: 'In-app notification saved successfully',
      durationMs: Date.now() - startTime,
    });

    // Delegate enqueue to Notification Foundation Queue Engine if queued
    if (isQueued) {
      await notificationService.enqueueNotification({
        channel: 'in_app',
        recipient: { userId: recipientId },
        title: dto.title,
        body: dto.body,
        data: dto.dataPayload,
        locale: dto.locale,
      });
    }

    return this.mapToResponseDTO(createdNotification);
  }

  public async getNotifications(filter: InAppFilterDTO): Promise<InAppListResponseDTO> {
    const validation = this.validateFilterDTO(filter);
    if (!validation.valid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Invalid filter criteria: ${validation.errors.join(', ')}`
      );
    }

    const { items, total, unreadCount } = await this.repository.listNotifications(filter);

    const page = filter.page && filter.page > 0 ? filter.page : 1;
    const limit = filter.limit && filter.limit > 0 ? filter.limit : 20;
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items: items.map((item) => this.mapToResponseDTO(item)),
      total,
      page,
      limit,
      totalPages,
      unreadCount,
    };
  }

  public async getNotificationById(
    id: string,
    recipientId?: string
  ): Promise<InAppResponseDTO> {
    if (!id || id.trim() === '') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Notification ID is required.');
    }

    const notification = await this.repository.findById(id);
    if (!notification) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Notification with ID '${id}' not found.`);
    }

    // Access control verification: recipient must match or be BROADCAST
    if (
      recipientId &&
      notification.recipientId !== recipientId &&
      notification.recipientId !== 'BROADCAST'
    ) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Access denied: You do not have permission to view this notification.'
      );
    }

    return this.mapToResponseDTO(notification);
  }

  public async markAsRead(id: string, recipientId?: string): Promise<InAppResponseDTO> {
    const notification = await this.repository.findById(id);
    if (!notification) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Notification with ID '${id}' not found.`);
    }

    if (
      recipientId &&
      notification.recipientId !== recipientId &&
      notification.recipientId !== 'BROADCAST'
    ) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Access denied: You cannot update this notification.'
      );
    }

    const updated = await this.repository.markAsRead(id);
    if (!updated) {
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to mark notification as read.');
    }

    await this.repository.createHistoryRecord({
      notificationId: id,
      event: 'read',
      details: { recipientId: recipientId || notification.recipientId },
    });

    return this.mapToResponseDTO(updated);
  }

  public async markAllAsRead(recipientId: string): Promise<{ updatedCount: number }> {
    if (!recipientId || recipientId.trim() === '') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Recipient ID is required.');
    }

    const updatedCount = await this.repository.markAllAsRead(recipientId);

    return { updatedCount };
  }

  public async archiveNotification(
    id: string,
    recipientId?: string
  ): Promise<InAppResponseDTO> {
    const notification = await this.repository.findById(id);
    if (!notification) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Notification with ID '${id}' not found.`);
    }

    if (
      recipientId &&
      notification.recipientId !== recipientId &&
      notification.recipientId !== 'BROADCAST'
    ) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Access denied: You cannot archive this notification.'
      );
    }

    const archived = await this.repository.archiveNotification(id);
    if (!archived) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        'Failed to archive notification.'
      );
    }

    await this.repository.createHistoryRecord({
      notificationId: id,
      event: 'archived',
      details: { recipientId: recipientId || notification.recipientId },
    });

    return this.mapToResponseDTO(archived);
  }

  public async deleteNotification(
    id: string,
    recipientId?: string
  ): Promise<{ success: boolean; id: string }> {
    const notification = await this.repository.findById(id);
    if (!notification) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Notification with ID '${id}' not found.`);
    }

    if (
      recipientId &&
      notification.recipientId !== recipientId &&
      notification.recipientId !== 'BROADCAST'
    ) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Access denied: You cannot delete this notification.'
      );
    }

    const success = await this.repository.deleteNotification(id);
    if (!success) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        'Failed to delete notification.'
      );
    }

    await this.repository.createHistoryRecord({
      notificationId: id,
      event: 'deleted',
      details: { recipientId: recipientId || notification.recipientId },
    });

    return { success, id };
  }

  // ==========================================
  // Helper Mapper — Ensures Security (No Secrets / Internal Paths)
  // ==========================================

  private mapToResponseDTO(notification: InAppNotification): InAppResponseDTO {
    return {
      id: notification.id,
      recipientId: notification.recipientId,
      category: notification.category,
      priority: notification.priority,
      title: notification.title,
      body: notification.body,
      dataPayload: notification.dataPayload,
      actionUrl: notification.actionUrl,
      read: notification.read,
      readAt: notification.readAt,
      archived: notification.archived,
      archivedAt: notification.archivedAt,
      locale: notification.locale,
      scheduledAt: notification.scheduledAt,
      expiresAt: notification.expiresAt,
      deliveryStatus: notification.deliveryStatus,
      createdAt: notification.createdAt,
      updatedAt: notification.updatedAt,
    };
  }
}

export const defaultInAppService = new InAppService();
