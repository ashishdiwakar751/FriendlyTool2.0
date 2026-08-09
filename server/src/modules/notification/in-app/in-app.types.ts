/**
 * Phase 12.4 — In-App Notifications
 * In-App Types, Enums & DTOs
 * Pure TypeScript types for In-App Notification Module.
 */

// ==========================================
// Enums & Base Types
// ==========================================

export type InAppCategory =
  | 'user'
  | 'broadcast'
  | 'system'
  | 'tool_completion'
  | 'billing'
  | 'security';

export type InAppPriority = 'low' | 'normal' | 'high' | 'urgent';

export type InAppDeliveryStatus =
  | 'pending'
  | 'queued'
  | 'delivered'
  | 'failed'
  | 'expired';

export type InAppNotificationEvent =
  | 'created'
  | 'queued'
  | 'delivered'
  | 'read'
  | 'unread'
  | 'archived'
  | 'deleted'
  | 'retried'
  | 'expired'
  | 'failed';

// ==========================================
// Domain Models (Repository Entities)
// ==========================================

export interface InAppNotification {
  id: string;
  recipientId: string; // User ID or 'BROADCAST'
  category: InAppCategory;
  priority: InAppPriority;
  title: string;
  body: string;
  dataPayload?: Record<string, unknown>;
  actionUrl?: string;
  read: boolean;
  readAt?: Date;
  archived: boolean;
  archivedAt?: Date;
  deleted: boolean;
  deletedAt?: Date;
  locale?: string;
  scheduledAt?: Date;
  expiresAt?: Date;
  deliveryStatus: InAppDeliveryStatus;
  attempts: number;
  maxRetries: number;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationHistory {
  id: string;
  notificationId: string;
  event: InAppNotificationEvent;
  timestamp: Date;
  details?: Record<string, unknown>;
}

export interface DeliveryAttempt {
  id: string;
  notificationId: string;
  attemptNumber: number;
  status: 'success' | 'failed';
  response?: string;
  error?: string;
  durationMs: number;
  timestamp: Date;
}

// ==========================================
// DTOs & Queries
// ==========================================

export interface SendInAppDTO {
  recipientId?: string;
  isBroadcast?: boolean;
  category: InAppCategory;
  priority?: InAppPriority;
  title: string;
  body: string;
  dataPayload?: Record<string, unknown>;
  actionUrl?: string;
  locale?: string;
  scheduledAt?: string | Date;
  ttlSeconds?: number;
  expiresAt?: string | Date;
  queued?: boolean;
  maxRetries?: number;
  metadata?: Record<string, unknown>;
}

export interface InAppFilterDTO {
  recipientId?: string;
  category?: InAppCategory;
  priority?: InAppPriority;
  read?: boolean;
  archived?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'priority' | 'readAt';
  sortOrder?: 'asc' | 'desc';
}

export interface InAppResponseDTO {
  id: string;
  recipientId: string;
  category: InAppCategory;
  priority: InAppPriority;
  title: string;
  body: string;
  dataPayload?: Record<string, unknown>;
  actionUrl?: string;
  read: boolean;
  readAt?: Date;
  archived: boolean;
  archivedAt?: Date;
  locale?: string;
  scheduledAt?: Date;
  expiresAt?: Date;
  deliveryStatus: InAppDeliveryStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface InAppListResponseDTO {
  items: InAppResponseDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount: number;
}

export interface InAppValidationResult {
  valid: boolean;
  errors: string[];
}
