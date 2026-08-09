/**
 * Phase 12.4 — In-App Notifications
 * In-App Repository
 * Database-only persistence abstraction for InAppNotification, NotificationHistory, and DeliveryAttempt.
 * NO business logic.
 */

import type { IInAppRepository } from './in-app.interface.js';
import type {
  DeliveryAttempt,
  InAppFilterDTO,
  InAppNotification,
  NotificationHistory,
} from './in-app.types.js';

export class InAppRepository implements IInAppRepository {
  private static instance: InAppRepository;

  private notifications: Map<string, InAppNotification> = new Map();
  private historyRecords: Map<string, NotificationHistory[]> = new Map(); // notificationId -> history
  private deliveryAttempts: Map<string, DeliveryAttempt[]> = new Map(); // notificationId -> attempts

  public static getInstance(): InAppRepository {
    if (!InAppRepository.instance) {
      InAppRepository.instance = new InAppRepository();
    }
    return InAppRepository.instance;
  }

  // ==========================================
  // InAppNotification Operations
  // ==========================================

  public async createNotification(data: Partial<InAppNotification>): Promise<InAppNotification> {
    const id = data.id || `inapp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date();

    const record: InAppNotification = {
      id,
      recipientId: data.recipientId || 'BROADCAST',
      category: data.category || 'user',
      priority: data.priority || 'normal',
      title: data.title || '',
      body: data.body || '',
      dataPayload: data.dataPayload || {},
      actionUrl: data.actionUrl,
      read: data.read ?? false,
      readAt: data.readAt,
      archived: data.archived ?? false,
      archivedAt: data.archivedAt,
      deleted: data.deleted ?? false,
      deletedAt: data.deletedAt,
      locale: data.locale,
      scheduledAt: data.scheduledAt,
      expiresAt: data.expiresAt,
      deliveryStatus: data.deliveryStatus || 'pending',
      attempts: data.attempts ?? 0,
      maxRetries: data.maxRetries ?? 3,
      metadata: data.metadata || {},
      createdAt: data.createdAt || now,
      updatedAt: now,
    };

    this.notifications.set(id, record);
    return { ...record };
  }

  public async findById(id: string): Promise<InAppNotification | null> {
    const record = this.notifications.get(id);
    if (!record || record.deleted) return null;
    return { ...record };
  }

  public async updateNotification(
    id: string,
    updates: Partial<InAppNotification>
  ): Promise<InAppNotification | null> {
    const existing = this.notifications.get(id);
    if (!existing) return null;

    const updated: InAppNotification = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.notifications.set(id, updated);
    return { ...updated };
  }

  public async deleteNotification(id: string): Promise<boolean> {
    const existing = this.notifications.get(id);
    if (!existing) return false;

    const now = new Date();
    existing.deleted = true;
    existing.deletedAt = now;
    existing.updatedAt = now;
    this.notifications.set(id, existing);
    return true;
  }

  public async listNotifications(
    filter: InAppFilterDTO
  ): Promise<{ items: InAppNotification[]; total: number; unreadCount: number }> {
    const now = new Date();
    let list = Array.from(this.notifications.values()).filter((item) => !item.deleted);

    // Filter out expired items
    list = list.filter((item) => !item.expiresAt || item.expiresAt > now);

    // Filter by recipient (explicit recipientId OR broadcast)
    if (filter.recipientId) {
      list = list.filter(
        (item) => item.recipientId === filter.recipientId || item.recipientId === 'BROADCAST'
      );
    }

    // Filter by category
    if (filter.category) {
      list = list.filter((item) => item.category === filter.category);
    }

    // Filter by priority
    if (filter.priority) {
      list = list.filter((item) => item.priority === filter.priority);
    }

    // Filter by read status
    if (typeof filter.read === 'boolean') {
      list = list.filter((item) => item.read === filter.read);
    }

    // Filter by archived status
    if (typeof filter.archived === 'boolean') {
      list = list.filter((item) => item.archived === filter.archived);
    } else {
      // By default, exclude archived unless specified
      list = list.filter((item) => !item.archived);
    }

    // Filter by search string
    if (filter.search && filter.search.trim() !== '') {
      const q = filter.search.trim().toLowerCase();
      list = list.filter(
        (item) => item.title.toLowerCase().includes(q) || item.body.toLowerCase().includes(q)
      );
    }

    // Calculate total unread count for the matching list subset
    const unreadCount = list.filter((item) => !item.read).length;

    // Sorting
    const sortBy = filter.sortBy || 'createdAt';
    const sortOrder = filter.sortOrder || 'desc';

    list.sort((a, b) => {
      let valA: number = 0;
      let valB: number = 0;

      if (sortBy === 'createdAt') {
        valA = a.createdAt.getTime();
        valB = b.createdAt.getTime();
      } else if (sortBy === 'readAt') {
        valA = a.readAt ? a.readAt.getTime() : 0;
        valB = b.readAt ? b.readAt.getTime() : 0;
      } else if (sortBy === 'priority') {
        const pMap: Record<string, number> = { low: 1, normal: 2, high: 3, urgent: 4 };
        valA = pMap[a.priority] || 0;
        valB = pMap[b.priority] || 0;
      }

      return sortOrder === 'asc' ? valA - valB : valB - valA;
    });

    const total = list.length;
    const page = filter.page && filter.page > 0 ? filter.page : 1;
    const limit = filter.limit && filter.limit > 0 ? filter.limit : 20;
    const offset = (page - 1) * limit;

    const items = list.slice(offset, offset + limit).map((item) => ({ ...item }));

    return { items, total, unreadCount };
  }

  public async markAsRead(id: string): Promise<InAppNotification | null> {
    const existing = this.notifications.get(id);
    if (!existing || existing.deleted) return null;

    const now = new Date();
    existing.read = true;
    existing.readAt = now;
    existing.updatedAt = now;
    this.notifications.set(id, existing);
    return { ...existing };
  }

  public async markAllAsRead(recipientId: string): Promise<number> {
    let updatedCount = 0;
    const now = new Date();

    for (const [id, item] of this.notifications.entries()) {
      if (
        !item.deleted &&
        !item.read &&
        (item.recipientId === recipientId || item.recipientId === 'BROADCAST')
      ) {
        item.read = true;
        item.readAt = now;
        item.updatedAt = now;
        this.notifications.set(id, item);
        updatedCount++;
      }
    }

    return updatedCount;
  }

  public async archiveNotification(id: string): Promise<InAppNotification | null> {
    const existing = this.notifications.get(id);
    if (!existing || existing.deleted) return null;

    const now = new Date();
    existing.archived = true;
    existing.archivedAt = now;
    existing.updatedAt = now;
    this.notifications.set(id, existing);
    return { ...existing };
  }

  // ==========================================
  // NotificationHistory Operations
  // ==========================================

  public async createHistoryRecord(data: Partial<NotificationHistory>): Promise<NotificationHistory> {
    const id = data.id || `inapp_hist_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const notificationId = data.notificationId || '';

    const record: NotificationHistory = {
      id,
      notificationId,
      event: data.event || 'created',
      timestamp: data.timestamp || new Date(),
      details: data.details || {},
    };

    const existingList = this.historyRecords.get(notificationId) || [];
    existingList.push(record);
    this.historyRecords.set(notificationId, existingList);

    return { ...record };
  }

  public async getHistoryByNotificationId(notificationId: string): Promise<NotificationHistory[]> {
    const records = this.historyRecords.get(notificationId) || [];
    return records.map((rec) => ({ ...rec }));
  }

  // ==========================================
  // DeliveryAttempt Operations
  // ==========================================

  public async createDeliveryAttempt(data: Partial<DeliveryAttempt>): Promise<DeliveryAttempt> {
    const id = data.id || `inapp_att_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const notificationId = data.notificationId || '';

    const record: DeliveryAttempt = {
      id,
      notificationId,
      attemptNumber: data.attemptNumber || 1,
      status: data.status || 'failed',
      response: data.response,
      error: data.error,
      durationMs: data.durationMs || 0,
      timestamp: data.timestamp || new Date(),
    };

    const existingList = this.deliveryAttempts.get(notificationId) || [];
    existingList.push(record);
    this.deliveryAttempts.set(notificationId, existingList);

    return { ...record };
  }

  public async getDeliveryAttemptsByNotificationId(notificationId: string): Promise<DeliveryAttempt[]> {
    const records = this.deliveryAttempts.get(notificationId) || [];
    return records.map((rec) => ({ ...rec }));
  }
}

export const defaultInAppRepository = InAppRepository.getInstance();
