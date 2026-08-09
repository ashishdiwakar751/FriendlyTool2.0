/**
 * Phase 12.3 — Push Notifications
 * Push Notification Interfaces
 * Contracts for Provider Adapters, Database Repository, Business Service, and HTTP Controller.
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  DeliveryAttempt,
  NotificationHistory,
  PushDevice,
  PushNotificationLog,
  PushNotificationStatus,
  PushPlatform,
  PushSendResponseDTO,
  PushStatusResponseDTO,
  RegisterDeviceDTO,
  SendPushDTO,
  TopicSubscriptionDTO,
} from './push.types.js';

/**
 * Provider Abstraction Contract for Push Notifications (FCM, WebPush, APNs, OneSignal)
 */
export interface IPushProvider {
  readonly providerName: string;
  readonly platform: PushPlatform;
  sendSingle(
    token: string,
    payload: SendPushDTO
  ): Promise<{ success: boolean; messageId?: string; error?: string }>;
  sendBatch(
    tokens: string[],
    payload: SendPushDTO
  ): Promise<{ successCount: number; failureCount: number; errors?: string[] }>;
  sendTopic(
    topic: string,
    payload: SendPushDTO
  ): Promise<{ success: boolean; messageId?: string; error?: string }>;
  subscribeToTopic(tokens: string[], topic: string): Promise<{ success: boolean; error?: string }>;
  unsubscribeFromTopic(tokens: string[], topic: string): Promise<{ success: boolean; error?: string }>;
}

/**
 * Push Repository Contract — Database Operations ONLY
 */
export interface IPushRepository {
  // PushNotificationLog Operations
  createPushLog(data: Partial<PushNotificationLog>): Promise<PushNotificationLog>;
  findPushLogById(id: string): Promise<PushNotificationLog | null>;
  updatePushLog(id: string, updates: Partial<PushNotificationLog>): Promise<PushNotificationLog | null>;
  listPushLogs(filter?: {
    status?: PushNotificationStatus;
    limit?: number;
    offset?: number;
  }): Promise<PushNotificationLog[]>;

  // PushDevice Operations
  registerOrUpdateDevice(data: Partial<PushDevice>): Promise<PushDevice>;
  findDeviceByToken(token: string): Promise<PushDevice | null>;
  findDevicesByUserId(userId: string): Promise<PushDevice[]>;
  findActiveDevices(platform?: PushPlatform): Promise<PushDevice[]>;
  deactivateDevice(token: string): Promise<boolean>;
  addTopicToDevice(token: string, topic: string): Promise<PushDevice | null>;
  removeTopicFromDevice(token: string, topic: string): Promise<PushDevice | null>;

  // NotificationHistory Operations
  createHistoryRecord(data: Partial<NotificationHistory>): Promise<NotificationHistory>;
  getHistoryByPushLogId(pushLogId: string): Promise<NotificationHistory[]>;

  // DeliveryAttempt Operations
  createDeliveryAttempt(data: Partial<DeliveryAttempt>): Promise<DeliveryAttempt>;
  getDeliveryAttemptsByPushLogId(pushLogId: string): Promise<DeliveryAttempt[]>;
}

/**
 * Push Service Contract — Business Logic ONLY
 */
export interface IPushService {
  sendPush(dto: SendPushDTO): Promise<PushSendResponseDTO>;
  registerDevice(dto: RegisterDeviceDTO): Promise<PushDevice>;
  subscribeToTopic(dto: TopicSubscriptionDTO): Promise<{ success: boolean; topic: string; token: string }>;
  unsubscribeFromTopic(dto: TopicSubscriptionDTO): Promise<{ success: boolean; topic: string; token: string }>;
  getPushStatus(id: string): Promise<PushStatusResponseDTO>;
}

/**
 * Push Controller Contract — HTTP Handlers
 */
export interface IPushController {
  sendPush(req: Request, res: Response, next: NextFunction): Promise<void>;
  registerDevice(req: Request, res: Response, next: NextFunction): Promise<void>;
  subscribeToTopic(req: Request, res: Response, next: NextFunction): Promise<void>;
  unsubscribeFromTopic(req: Request, res: Response, next: NextFunction): Promise<void>;
  getPushStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
}
