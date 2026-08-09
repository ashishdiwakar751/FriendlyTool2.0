/**
 * Phase 12.4 — In-App Notifications
 * In-App Notification Interfaces
 * Contracts for Database Repository, Business Service, and HTTP Controller.
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  DeliveryAttempt,
  InAppFilterDTO,
  InAppListResponseDTO,
  InAppNotification,
  InAppResponseDTO,
  NotificationHistory,
  SendInAppDTO,
} from './in-app.types.js';

/**
 * In-App Repository Contract — Database Operations ONLY
 */
export interface IInAppRepository {
  // Notification Operations
  createNotification(data: Partial<InAppNotification>): Promise<InAppNotification>;
  findById(id: string): Promise<InAppNotification | null>;
  updateNotification(id: string, updates: Partial<InAppNotification>): Promise<InAppNotification | null>;
  deleteNotification(id: string): Promise<boolean>;
  listNotifications(
    filter: InAppFilterDTO
  ): Promise<{ items: InAppNotification[]; total: number; unreadCount: number }>;
  markAsRead(id: string): Promise<InAppNotification | null>;
  markAllAsRead(recipientId: string): Promise<number>;
  archiveNotification(id: string): Promise<InAppNotification | null>;

  // NotificationHistory Operations
  createHistoryRecord(data: Partial<NotificationHistory>): Promise<NotificationHistory>;
  getHistoryByNotificationId(notificationId: string): Promise<NotificationHistory[]>;

  // DeliveryAttempt Operations
  createDeliveryAttempt(data: Partial<DeliveryAttempt>): Promise<DeliveryAttempt>;
  getDeliveryAttemptsByNotificationId(notificationId: string): Promise<DeliveryAttempt[]>;
}

/**
 * In-App Service Contract — Business Logic ONLY
 */
export interface IInAppService {
  sendNotification(dto: SendInAppDTO): Promise<InAppResponseDTO>;
  getNotifications(filter: InAppFilterDTO): Promise<InAppListResponseDTO>;
  getNotificationById(id: string, recipientId?: string): Promise<InAppResponseDTO>;
  markAsRead(id: string, recipientId?: string): Promise<InAppResponseDTO>;
  markAllAsRead(recipientId: string): Promise<{ updatedCount: number }>;
  archiveNotification(id: string, recipientId?: string): Promise<InAppResponseDTO>;
  deleteNotification(id: string, recipientId?: string): Promise<{ success: boolean; id: string }>;
}

/**
 * In-App Controller Contract — HTTP Handlers
 */
export interface IInAppController {
  sendNotification(req: Request, res: Response, next: NextFunction): Promise<void>;
  getNotifications(req: Request, res: Response, next: NextFunction): Promise<void>;
  getNotificationById(req: Request, res: Response, next: NextFunction): Promise<void>;
  markAsRead(req: Request, res: Response, next: NextFunction): Promise<void>;
  markAllAsRead(req: Request, res: Response, next: NextFunction): Promise<void>;
  archiveNotification(req: Request, res: Response, next: NextFunction): Promise<void>;
  deleteNotification(req: Request, res: Response, next: NextFunction): Promise<void>;
}
