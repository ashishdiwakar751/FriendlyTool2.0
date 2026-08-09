/**
 * Admin Panel UI - Service Interface Contract
 * Phase 10.8 — Admin Panel UI
 */

import type {
  AdminDashboardSummary,
  SystemStatusSummary,
  AdminUser,
  UserFilterOptions,
  CreateUserPayload,
  UpdateUserPayload,
  UserRoleUpdatePayload,
  ToolUsageMetric,
  StorageUsageMetric,
  UserGrowthMetric,
  ProcessingJobMetric,
  AiUsageMetric,
  OcrUsageMetric,
  AdminAuditLog,
  LogFilterOptions,
  FeedbackItem,
  FeedbackFilterOptions,
  UpdateFeedbackStatusPayload,
  SystemSettings,
  ExportOptions,
} from './admin.types.js';

export interface IAdminService {
  // Dashboard & Health
  getDashboardSummary(timeRange?: string): Promise<AdminDashboardSummary>;
  getSystemStatus(): Promise<SystemStatusSummary>;

  // User Management
  getUsers(filter?: UserFilterOptions): Promise<{ users: AdminUser[]; total: number; page: number; pageSize: number }>;
  getUserById(id: string): Promise<AdminUser | null>;
  createUser(payload: CreateUserPayload): Promise<AdminUser>;
  updateUser(id: string, payload: UpdateUserPayload): Promise<AdminUser>;
  updateUserRole(payload: UserRoleUpdatePayload): Promise<AdminUser>;
  deleteUser(id: string): Promise<boolean>;
  toggleUserStatus(id: string, status: AdminUser['status']): Promise<AdminUser>;

  // Analytics Loaders
  getToolAnalytics(timeRange?: string): Promise<ToolUsageMetric[]>;
  getStorageAnalytics(timeRange?: string): Promise<StorageUsageMetric[]>;
  getUserGrowthAnalytics(timeRange?: string): Promise<UserGrowthMetric[]>;
  getProcessingJobMetrics(): Promise<ProcessingJobMetric[]>;
  getAiUsageMetrics(): Promise<AiUsageMetric[]>;
  getOcrUsageMetrics(): Promise<OcrUsageMetric[]>;

  // Audit Logs
  getAuditLogs(filter?: LogFilterOptions): Promise<{ logs: AdminAuditLog[]; total: number; page: number; pageSize: number }>;

  // Feedback Moderation
  getFeedback(filter?: FeedbackFilterOptions): Promise<{ items: FeedbackItem[]; total: number; page: number; pageSize: number }>;
  updateFeedbackStatus(id: string, payload: UpdateFeedbackStatusPayload): Promise<FeedbackItem>;
  deleteFeedback(id: string): Promise<boolean>;

  // Settings & Feature Flags
  getSettings(): Promise<SystemSettings>;
  updateSettings(settings: Partial<SystemSettings>): Promise<SystemSettings>;
  toggleFeatureFlag(flagKey: string, enabled: boolean): Promise<SystemSettings>;
  setMaintenanceMode(enabled: boolean, message?: string): Promise<SystemSettings>;

  // Export Helper
  exportData<T extends Record<string, unknown>>(data: T[], options: ExportOptions): Promise<boolean>;

  // Polling & Cache Control
  startPolling(callback: () => void, intervalMs?: number): () => void;
  clearCache(): void;
}
