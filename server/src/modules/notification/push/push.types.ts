/**
 * Phase 12.3 — Push Notifications
 * Push Types, Enums & DTOs
 * Pure TypeScript types for Push Notification Module.
 */

// ==========================================
// Enums & Base Types
// ==========================================

export type PushPlatform = 'fcm' | 'webpush' | 'apns' | 'onesignal' | 'android' | 'ios' | 'web';

export type PushPriority = 'normal' | 'high';

export type PushNotificationStatus =
  | 'draft'
  | 'pending'
  | 'queued'
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'retried'
  | 'cancelled';

export type PushTargetType = 'single_device' | 'multi_device' | 'topic' | 'broadcast';

export interface WebPushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface WebPushSubscription {
  endpoint: string;
  keys: WebPushSubscriptionKeys;
}

// ==========================================
// Domain Models (Repository Entities)
// ==========================================

export interface PushNotificationLog {
  id: string;
  targetType: PushTargetType;
  tokens?: string[];
  topic?: string;
  title: string;
  body: string;
  imageUrl?: string;
  dataPayload?: Record<string, string>;
  ttl?: number;
  priority: PushPriority;
  status: PushNotificationStatus;
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  errorMessage?: string;
  attempts: number;
  maxRetries: number;
  templateId?: string;
  locale?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface PushDevice {
  id: string;
  userId?: string;
  token: string;
  platform: PushPlatform;
  webPushSubscription?: WebPushSubscription;
  topics: string[];
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
  isActive: boolean;
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationHistory {
  id: string;
  pushLogId: string;
  event:
    | 'queued'
    | 'sending'
    | 'sent'
    | 'delivered'
    | 'failed'
    | 'retried'
    | 'subscribed'
    | 'unsubscribed';
  timestamp: Date;
  details?: Record<string, unknown>;
}

export interface DeliveryAttempt {
  id: string;
  pushLogId: string;
  attemptNumber: number;
  status: 'success' | 'failed';
  response?: string;
  error?: string;
  durationMs: number;
  timestamp: Date;
}

// ==========================================
// DTOs
// ==========================================

export interface SendPushDTO {
  targetType?: PushTargetType;
  token?: string;
  tokens?: string[];
  topic?: string;
  title: string;
  body: string;
  imageUrl?: string;
  data?: Record<string, string>;
  ttl?: number;
  priority?: PushPriority;
  templateCode?: string;
  variables?: Record<string, unknown>;
  locale?: string;
  scheduledAt?: string | Date;
  maxRetries?: number;
  metadata?: Record<string, unknown>;
}

export interface RegisterDeviceDTO {
  userId?: string;
  token: string;
  platform: PushPlatform;
  webPushSubscription?: WebPushSubscription;
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
}

export interface TopicSubscriptionDTO {
  token: string;
  topic: string;
}

export interface PushSendResponseDTO {
  id: string;
  targetType: PushTargetType;
  status: PushNotificationStatus;
  recipientCount: number;
  title: string;
  priority: PushPriority;
  queued: boolean;
  scheduledAt?: Date;
  sentAt?: Date;
  createdAt: Date;
}

export interface PushStatusResponseDTO {
  id: string;
  targetType: PushTargetType;
  status: PushNotificationStatus;
  title: string;
  body: string;
  priority: PushPriority;
  attempts: number;
  maxRetries: number;
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  errorMessage?: string;
  history: NotificationHistory[];
  deliveryAttempts: DeliveryAttempt[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PushValidationResult {
  valid: boolean;
  errors: string[];
}
