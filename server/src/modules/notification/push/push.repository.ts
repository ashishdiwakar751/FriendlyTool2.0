/**
 * Phase 12.3 — Push Notifications
 * Push Repository
 * Database-only persistence abstraction for PushNotificationLog, PushDevice, NotificationHistory, and DeliveryAttempt.
 * NO business logic.
 */

import type { IPushRepository } from './push.interface.js';
import type {
  DeliveryAttempt,
  NotificationHistory,
  PushDevice,
  PushNotificationLog,
  PushNotificationStatus,
  PushPlatform,
} from './push.types.js';

export class PushRepository implements IPushRepository {
  private static instance: PushRepository;

  private pushLogs: Map<string, PushNotificationLog> = new Map();
  private devices: Map<string, PushDevice> = new Map(); // token -> PushDevice
  private historyRecords: Map<string, NotificationHistory[]> = new Map(); // pushLogId -> records
  private deliveryAttempts: Map<string, DeliveryAttempt[]> = new Map(); // pushLogId -> attempts

  public static getInstance(): PushRepository {
    if (!PushRepository.instance) {
      PushRepository.instance = new PushRepository();
    }
    return PushRepository.instance;
  }

  // ==========================================
  // PushNotificationLog Operations
  // ==========================================

  public async createPushLog(data: Partial<PushNotificationLog>): Promise<PushNotificationLog> {
    const id = data.id || `push_log_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date();

    const record: PushNotificationLog = {
      id,
      targetType: data.targetType || 'single_device',
      tokens: data.tokens || [],
      topic: data.topic,
      title: data.title || '',
      body: data.body || '',
      imageUrl: data.imageUrl,
      dataPayload: data.dataPayload || {},
      ttl: data.ttl,
      priority: data.priority || 'normal',
      status: data.status || 'pending',
      scheduledAt: data.scheduledAt,
      sentAt: data.sentAt,
      deliveredAt: data.deliveredAt,
      failedAt: data.failedAt,
      errorMessage: data.errorMessage,
      attempts: data.attempts ?? 0,
      maxRetries: data.maxRetries ?? 3,
      templateId: data.templateId,
      locale: data.locale,
      metadata: data.metadata || {},
      createdAt: data.createdAt || now,
      updatedAt: now,
    };

    this.pushLogs.set(id, record);
    return { ...record };
  }

  public async findPushLogById(id: string): Promise<PushNotificationLog | null> {
    const record = this.pushLogs.get(id);
    if (!record) return null;
    return { ...record };
  }

  public async updatePushLog(
    id: string,
    updates: Partial<PushNotificationLog>
  ): Promise<PushNotificationLog | null> {
    const existing = this.pushLogs.get(id);
    if (!existing) return null;

    const updated: PushNotificationLog = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.pushLogs.set(id, updated);
    return { ...updated };
  }

  public async listPushLogs(filter?: {
    status?: PushNotificationStatus;
    limit?: number;
    offset?: number;
  }): Promise<PushNotificationLog[]> {
    let logs = Array.from(this.pushLogs.values());

    if (filter?.status) {
      logs = logs.filter((log) => log.status === filter.status);
    }

    const offset = filter?.offset || 0;
    const limit = filter?.limit || 50;

    return logs.slice(offset, offset + limit).map((log) => ({ ...log }));
  }

  // ==========================================
  // PushDevice Operations
  // ==========================================

  public async registerOrUpdateDevice(data: Partial<PushDevice>): Promise<PushDevice> {
    const token = data.token;
    if (!token) {
      throw new Error('Device token is required for repository registration.');
    }

    const now = new Date();
    const existing = this.devices.get(token);

    if (existing) {
      const updatedDevice: PushDevice = {
        ...existing,
        userId: data.userId ?? existing.userId,
        platform: data.platform ?? existing.platform,
        webPushSubscription: data.webPushSubscription ?? existing.webPushSubscription,
        topics: data.topics ?? existing.topics,
        deviceModel: data.deviceModel ?? existing.deviceModel,
        osVersion: data.osVersion ?? existing.osVersion,
        appVersion: data.appVersion ?? existing.appVersion,
        isActive: data.isActive ?? true,
        lastActiveAt: now,
        updatedAt: now,
      };
      this.devices.set(token, updatedDevice);
      return { ...updatedDevice };
    }

    const id = data.id || `dev_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const newDevice: PushDevice = {
      id,
      userId: data.userId,
      token,
      platform: data.platform || 'fcm',
      webPushSubscription: data.webPushSubscription,
      topics: data.topics || [],
      deviceModel: data.deviceModel,
      osVersion: data.osVersion,
      appVersion: data.appVersion,
      isActive: true,
      lastActiveAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.devices.set(token, newDevice);
    return { ...newDevice };
  }

  public async findDeviceByToken(token: string): Promise<PushDevice | null> {
    const device = this.devices.get(token);
    if (!device) return null;
    return { ...device };
  }

  public async findDevicesByUserId(userId: string): Promise<PushDevice[]> {
    return Array.from(this.devices.values())
      .filter((dev) => dev.userId === userId && dev.isActive)
      .map((dev) => ({ ...dev }));
  }

  public async findActiveDevices(platform?: PushPlatform): Promise<PushDevice[]> {
    let list = Array.from(this.devices.values()).filter((dev) => dev.isActive);
    if (platform) {
      list = list.filter((dev) => dev.platform === platform);
    }
    return list.map((dev) => ({ ...dev }));
  }

  public async deactivateDevice(token: string): Promise<boolean> {
    const device = this.devices.get(token);
    if (!device) return false;
    device.isActive = false;
    device.updatedAt = new Date();
    this.devices.set(token, device);
    return true;
  }

  public async addTopicToDevice(token: string, topic: string): Promise<PushDevice | null> {
    const device = this.devices.get(token);
    if (!device) return null;

    if (!device.topics.includes(topic)) {
      device.topics.push(topic);
      device.updatedAt = new Date();
      this.devices.set(token, device);
    }

    return { ...device };
  }

  public async removeTopicFromDevice(token: string, topic: string): Promise<PushDevice | null> {
    const device = this.devices.get(token);
    if (!device) return null;

    device.topics = device.topics.filter((t) => t !== topic);
    device.updatedAt = new Date();
    this.devices.set(token, device);

    return { ...device };
  }

  // ==========================================
  // NotificationHistory Operations
  // ==========================================

  public async createHistoryRecord(data: Partial<NotificationHistory>): Promise<NotificationHistory> {
    const id = data.id || `push_hist_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const pushLogId = data.pushLogId || '';

    const record: NotificationHistory = {
      id,
      pushLogId,
      event: data.event || 'queued',
      timestamp: data.timestamp || new Date(),
      details: data.details || {},
    };

    const existingList = this.historyRecords.get(pushLogId) || [];
    existingList.push(record);
    this.historyRecords.set(pushLogId, existingList);

    return { ...record };
  }

  public async getHistoryByPushLogId(pushLogId: string): Promise<NotificationHistory[]> {
    const records = this.historyRecords.get(pushLogId) || [];
    return records.map((rec) => ({ ...rec }));
  }

  // ==========================================
  // DeliveryAttempt Operations
  // ==========================================

  public async createDeliveryAttempt(data: Partial<DeliveryAttempt>): Promise<DeliveryAttempt> {
    const id = data.id || `push_att_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const pushLogId = data.pushLogId || '';

    const record: DeliveryAttempt = {
      id,
      pushLogId,
      attemptNumber: data.attemptNumber || 1,
      status: data.status || 'failed',
      response: data.response,
      error: data.error,
      durationMs: data.durationMs || 0,
      timestamp: data.timestamp || new Date(),
    };

    const existingList = this.deliveryAttempts.get(pushLogId) || [];
    existingList.push(record);
    this.deliveryAttempts.set(pushLogId, existingList);

    return { ...record };
  }

  public async getDeliveryAttemptsByPushLogId(pushLogId: string): Promise<DeliveryAttempt[]> {
    const records = this.deliveryAttempts.get(pushLogId) || [];
    return records.map((rec) => ({ ...rec }));
  }
}

export const defaultPushRepository = PushRepository.getInstance();
