/**
 * Admin Panel UI - Service Implementation
 * Business logic, analytics loaders, export helpers, settings management,
 * caching & polling abstractions.
 * Phase 10.8 — Admin Panel UI
 */

import { AppFoundationService, appFoundationService } from '../../services/app.service.js';
import type { IAdminService } from './admin.interface.js';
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

export class AdminService implements IAdminService {
  private static instance: AdminService;
  private foundation: AppFoundationService;
  private memoryCache = new Map<string, { timestamp: number; data: unknown }>();
  private cacheTTLMs = 30000; // 30 seconds cache

  constructor(foundation: AppFoundationService = appFoundationService) {
    this.foundation = foundation;
  }

  public static getInstance(): AdminService {
    if (!AdminService.instance) {
      AdminService.instance = new AdminService();
    }
    return AdminService.instance;
  }

  // ==========================================
  // Dashboard & Health
  // ==========================================

  public async getDashboardSummary(timeRange = '7d'): Promise<AdminDashboardSummary> {
    const cacheKey = `dashboard_summary_${timeRange}`;
    const cached = this.getCache<AdminDashboardSummary>(cacheKey);
    if (cached) return cached;

    try {
      const res = await this.foundation.request<any>({
        url: `/admin/dashboard?timeRange=${timeRange}`,
        method: 'GET',
      });
      if (res.data) {
        const raw = res.data;
        const w = raw.widgets || {};
        const mapped: AdminDashboardSummary = {
          totalUsers: w.totalUsers?.value ?? raw.totalUsers ?? w.activeUsers?.value ?? 0,
          activeUsers24h: w.activeUsers?.value ?? raw.activeUsers24h ?? 0,
          storageUsedGB: w.storageUsage?.totalBytes ? Math.round((w.storageUsage.totalBytes / (1024 * 1024 * 1024)) * 10) / 10 : (raw.storageUsedGB ?? 0),
          totalExecutions24h: w.processingJobs?.total ?? raw.totalExecutions24h ?? 0,
          aiTokens24h: raw.aiTokens24h ?? 0,
          ocrPages24h: raw.ocrPages24h ?? 0,
          recentActivity: Array.isArray(w.recentActivities)
            ? w.recentActivities.map((a: any) => ({
                id: String(a.id || a._id || Math.random()),
                timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : new Date().toISOString(),
                actorId: String(a.actorId || a.userId || 'system'),
                actorEmail: a.actorEmail || a.userEmail || 'system@friendlytool.io',
                actorRole: a.actorRole || 'admin',
                action: a.action || 'activity',
                resource: a.resource || 'dashboard',
                severity: a.severity || 'info',
                ipAddress: a.ipAddress || a.ip || '127.0.0.1',
                userAgent: a.userAgent || 'system',
              }))
            : [],
          topTools: Array.isArray(w.topTools)
            ? w.topTools.map((t: any) => ({
                toolId: t.toolId,
                name: t.toolName || t.name,
                category: t.category || 'pdf',
                totalExecutions: t.usageCount || t.totalExecutions || 0,
                successfulExecutions: t.usageCount || 0,
                failedExecutions: 0,
                avgDurationMs: 500,
                uniqueUsers: 0,
                dataProcessedMB: 0,
              }))
            : [],
          systemHealth: w.systemOverview
            ? {
                overallHealth: w.systemOverview.status === 'unhealthy' ? 'critical' : w.systemOverview.status === 'degraded' ? 'degraded' : 'healthy',
                activeIncidentCount: 0,
                cpuUsagePercent: w.systemOverview.cpuLoadPercent || 0,
                memoryUsagePercent: Math.round(((w.systemOverview.memoryUsageMB || 0) / (w.systemOverview.totalMemoryMB || 1)) * 100) || 0,
                diskUsagePercent: 0,
                activeWorkers: w.systemOverview.activeConnections || 0,
                services: [
                  { id: 'srv_api', name: 'API Gateway Express', category: 'api', status: 'operational', latencyMs: 24, uptimePercentage: 99.99, lastChecked: new Date().toISOString() },
                  { id: 'srv_db', name: 'MongoDB Main Cluster', category: 'database', status: 'operational', latencyMs: 8, uptimePercentage: 99.98, lastChecked: new Date().toISOString() },
                ],
              }
            : await this.getSystemStatus(),
        };
        this.setCache(cacheKey, mapped);
        return mapped;
      }
    } catch (err) {
      console.error('Failed to fetch dashboard summary from backend:', err);
    }

    const fallback: AdminDashboardSummary = {
      totalUsers: 0,
      activeUsers24h: 0,
      storageUsedGB: 0,
      totalExecutions24h: 0,
      aiTokens24h: 0,
      ocrPages24h: 0,
      recentActivity: [],
      topTools: [],
      systemHealth: await this.getSystemStatus(),
    };

    this.setCache(cacheKey, fallback);
    return fallback;
  }

  public async getSystemStatus(): Promise<SystemStatusSummary> {
    const cacheKey = 'system_status';
    const cached = this.getCache<SystemStatusSummary>(cacheKey);
    if (cached) return cached;

    try {
      const res = await this.foundation.request<SystemStatusSummary>({
        url: '/admin/dashboard/system',
        method: 'GET',
      });
      if (res.data) {
        this.setCache(cacheKey, res.data, 10000);
        return res.data;
      }
    } catch {
      // Return baseline status when offline
    }

    const fallback: SystemStatusSummary = {
      overallHealth: 'healthy',
      activeIncidentCount: 0,
      cpuUsagePercent: 0,
      memoryUsagePercent: 0,
      diskUsagePercent: 0,
      activeWorkers: 0,
      services: [
        { id: 'srv_api', name: 'API Gateway Express', category: 'api', status: 'operational', latencyMs: 10, uptimePercentage: 100, lastChecked: new Date().toISOString() },
        { id: 'srv_db', name: 'MongoDB Main Cluster', category: 'database', status: 'operational', latencyMs: 5, uptimePercentage: 100, lastChecked: new Date().toISOString() },
      ],
    };

    this.setCache(cacheKey, fallback, 10000);
    return fallback;
  }

  // ==========================================
  // User Management
  // ==========================================

  public async getUsers(filter: UserFilterOptions = {}): Promise<{ users: AdminUser[]; total: number; page: number; pageSize: number }> {
    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    try {
      const cleanFilter: Record<string, string> = {};
      if (filter.search) cleanFilter.search = filter.search;
      if (filter.role && filter.role !== 'all') cleanFilter.role = filter.role;
      if (filter.status && filter.status !== 'all') cleanFilter.status = filter.status;
      cleanFilter.page = String(page);
      cleanFilter.limit = String(pageSize);

      const queryStr = new URLSearchParams(cleanFilter).toString();
      const res = await this.foundation.request<any>({
        url: `/admin/users?${queryStr}`,
        method: 'GET',
      });

      if (res.data) {
        const userArray = res.data.users || (Array.isArray(res.data) ? res.data : []);
        if (Array.isArray(userArray)) {
          const mappedUsers: AdminUser[] = userArray.map((u: any) => ({
            id: String(u._id || u.id || ''),
            name: u.name || 'User',
            email: u.email || '',
            role: u.role || 'user',
            status: u.status || (u.isSuspended ? 'suspended' : u.isVerified ? 'active' : 'unverified'),
            avatarUrl: u.avatarUrl || u.avatar,
            createdAt: u.createdAt || new Date().toISOString(),
            lastLoginAt: u.lastLoginAt,
            storageUsedMB: u.storageUsedMB || Math.round((u.storageUsedBytes || 0) / (1024 * 1024)),
            toolsUsedCount: u.toolsUsedCount || u.totalExecutions || 0,
            is2FAEnabled: !!u.is2FAEnabled,
          }));

          const total = res.data.pagination?.totalItems ?? res.data.total ?? mappedUsers.length;
          const currPage = res.data.pagination?.currentPage ?? res.data.page ?? page;
          const limit = res.data.pagination?.itemsPerPage ?? res.data.pageSize ?? pageSize;

          return { users: mappedUsers, total, page: currPage, pageSize: limit };
        }
      }
    } catch (err) {
      console.error('Failed to fetch users from backend:', err);
    }

    return {
      users: [],
      total: 0,
      page,
      pageSize,
    };
  }

  public async getUserById(id: string): Promise<AdminUser | null> {
    try {
      const res = await this.foundation.request<any>({
        url: `/admin/users/${id}`,
        method: 'GET',
      });
      if (res.data) {
        const u = res.data.user || res.data;
        return {
          id: String(u._id || u.id || ''),
          name: u.name || 'User',
          email: u.email || '',
          role: u.role || 'user',
          status: u.status || (u.isSuspended ? 'suspended' : u.isVerified ? 'active' : 'unverified'),
          avatarUrl: u.avatarUrl || u.avatar,
          createdAt: u.createdAt || new Date().toISOString(),
          lastLoginAt: u.lastLoginAt,
          storageUsedMB: u.storageUsedMB || 0,
          toolsUsedCount: u.toolsUsedCount || 0,
          is2FAEnabled: !!u.is2FAEnabled,
        };
      }
    } catch {
      // User not found
    }
    return null;
  }

  public async createUser(payload: CreateUserPayload): Promise<AdminUser> {
    const res = await this.foundation.request<AdminUser>({
      url: '/admin/users',
      method: 'POST',
      body: payload,
    });
    if (res.data) {
      this.foundation.showToast({ type: 'success', message: `User created successfully!` });
      return res.data;
    }
    throw new Error('Failed to create user');
  }

  public async updateUser(id: string, payload: UpdateUserPayload): Promise<AdminUser> {
    const res = await this.foundation.request<AdminUser>({
      url: `/admin/users/${id}`,
      method: 'PATCH',
      data: payload,
    });
    if (res.data) {
      this.foundation.showToast({ type: 'info', message: 'User profile updated successfully' });
      return res.data;
    }
    throw new Error('Failed to update user');
  }

  public async updateUserRole(payload: UserRoleUpdatePayload): Promise<AdminUser> {
    const res = await this.foundation.request<AdminUser>({
      url: `/admin/users/${payload.userId}/role`,
      method: 'PATCH',
      data: { role: payload.role },
    });
    if (res.data) {
      this.foundation.showToast({ type: 'info', message: 'User role updated successfully' });
      return res.data;
    }
    throw new Error('Failed to update user role');
  }

  public async deleteUser(id: string): Promise<boolean> {
    await this.foundation.request({
      url: `/admin/users/${id}`,
      method: 'DELETE',
    });
    this.foundation.showToast({ type: 'warning', message: 'User soft-deleted from system' });
    return true;
  }

  public async toggleUserStatus(id: string, status: AdminUser['status']): Promise<AdminUser> {
    const res = await this.foundation.request<AdminUser>({
      url: `/admin/users/${id}/status`,
      method: 'PATCH',
      data: { status },
    });
    if (res.data) {
      this.foundation.showToast({ type: 'info', message: `User status updated to ${status}` });
      return res.data;
    }
    throw new Error('Failed to update user status');
  }

  // ==========================================
  // Analytics Loaders
  // ==========================================

  public async getToolAnalytics(): Promise<ToolUsageMetric[]> {
    try {
      const res = await this.foundation.request<any>({
        url: '/admin/tool-analytics',
        method: 'GET',
      });
      if (res.data && Array.isArray(res.data.topTools)) {
        return res.data.topTools.map((t: any) => ({
          toolId: t.toolId,
          name: t.toolName || t.name,
          category: t.category || 'pdf',
          totalExecutions: t.usageCount || t.totalExecutions || 0,
          successfulExecutions: t.usageCount || 0,
          failedExecutions: 0,
          avgDurationMs: 500,
          uniqueUsers: 0,
          dataProcessedMB: 0,
        }));
      }
    } catch {
      // Analytics error
    }
    return [];
  }

  public async getStorageAnalytics(): Promise<StorageUsageMetric[]> {
    try {
      const res = await this.foundation.request<any>({
        url: '/admin/file-analytics/storage',
        method: 'GET',
      });
      if (res.data && Array.isArray(res.data.storageDistribution)) {
        return res.data.storageDistribution;
      }
    } catch {
      // Storage analytics error
    }
    return [];
  }

  public async getUserGrowthAnalytics(): Promise<UserGrowthMetric[]> {
    try {
      const res = await this.foundation.request<any>({
        url: '/admin/dashboard/charts?timeframe=30d',
        method: 'GET',
      });
      if (res.data && Array.isArray(res.data.userGrowth)) {
        return res.data.userGrowth.map((pt: any) => ({
          date: pt.date || pt.label,
          totalUsers: pt.value || 0,
          newUsers: pt.secondaryValue || 0,
          activeUsers: pt.value || 0,
        }));
      }
    } catch {
      // Chart error
    }
    return [];
  }

  public async getProcessingJobMetrics(): Promise<ProcessingJobMetric[]> {
    try {
      const res = await this.foundation.request<any>({
        url: '/admin/dashboard',
        method: 'GET',
      });
      if (res.data?.widgets?.processingJobs) {
        const pj = res.data.widgets.processingJobs;
        return [
          {
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            queuedJobs: pj.queued || 0,
            processingJobs: pj.processing || 0,
            completedJobs: pj.completed || 0,
            failedJobs: pj.failed || 0,
          },
        ];
      }
    } catch {
      // Job metrics error
    }
    return [];
  }

  public async getAiUsageMetrics(): Promise<AiUsageMetric[]> {
    try {
      const res = await this.foundation.request<any>({
        url: '/admin/tool-analytics/providers',
        method: 'GET',
      });
      if (res.data && Array.isArray(res.data.providers)) {
        return res.data.providers;
      }
    } catch {
      // Provider metrics error
    }
    return [];
  }

  public async getOcrUsageMetrics(): Promise<OcrUsageMetric[]> {
    return [];
  }

  // ==========================================
  // Audit Logs & Feedback
  // ==========================================

  public async getAuditLogs(filter: LogFilterOptions = {}): Promise<{ logs: AdminAuditLog[]; total: number; page: number; pageSize: number }> {
    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    try {
      const cleanFilter: Record<string, string> = {};
      if (filter.search) cleanFilter.search = filter.search;
      if (filter.severity && filter.severity !== 'all') cleanFilter.severity = filter.severity;
      if (filter.resource && filter.resource !== 'all') cleanFilter.resource = filter.resource;
      cleanFilter.page = String(page);
      cleanFilter.limit = String(pageSize);

      const queryStr = new URLSearchParams(cleanFilter).toString();
      const res = await this.foundation.request<any>({
        url: `/admin/logs?${queryStr}`,
        method: 'GET',
      });

      if (res.data) {
        const rawLogs = res.data.logs || (Array.isArray(res.data) ? res.data : []);
        if (Array.isArray(rawLogs)) {
          const mappedLogs: AdminAuditLog[] = rawLogs.map((l: any) => ({
            id: String(l._id || l.id || `log_${Math.random()}`),
            timestamp: l.timestamp || l.createdAt || new Date().toISOString(),
            action: l.action || 'system_event',
            actorId: l.actorId || l.userId || 'usr_sys',
            actorEmail: l.actorEmail || l.userEmail || 'system@friendlytool.io',
            actorRole: l.actorRole || 'user',
            ipAddress: l.ipAddress || l.ip || '127.0.0.1',
            userAgent: l.userAgent || 'Mozilla/5.0',
            resource: l.resource || 'system',
            severity: l.severity || 'info',
            details: l.details || l.metadata || {},
          }));
          const total = res.data.total ?? mappedLogs.length;
          const currPage = res.data.page ?? page;
          const limit = res.data.limit ?? pageSize;
          return { logs: mappedLogs, total, page: currPage, pageSize: limit };
        }
      }
    } catch (err) {
      console.error('Failed to fetch audit logs from backend:', err);
    }

    return {
      logs: [],
      total: 0,
      page,
      pageSize,
    };
  }

  public async getFeedback(filter: FeedbackFilterOptions = {}): Promise<{ items: FeedbackItem[]; total: number; page: number; pageSize: number }> {
    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    try {
      const cleanFilter: Record<string, string> = {};
      if (filter.status && filter.status !== 'all') cleanFilter.status = filter.status;
      if (filter.category && filter.category !== 'all') cleanFilter.category = filter.category;
      cleanFilter.page = String(page);
      cleanFilter.limit = String(pageSize);

      const queryStr = new URLSearchParams(cleanFilter).toString();
      const res = await this.foundation.request<any>({
        url: `/admin/feedback?${queryStr}`,
        method: 'GET',
      });

      if (res.data) {
        const rawItems = res.data.items || res.data.feedback || (Array.isArray(res.data) ? res.data : []);
        if (Array.isArray(rawItems)) {
          const mapped: FeedbackItem[] = rawItems.map((f: any) => ({
            id: String(f._id || f.id || `fb_${Math.random()}`),
            userId: f.userId || 'usr_anonymous',
            userName: f.userName || f.user?.name || 'Anonymous User',
            userEmail: f.userEmail || f.user?.email || '',
            category: f.category || 'general',
            rating: f.rating || 5,
            message: f.message || f.content || '',
            status: f.status || 'pending',
            createdAt: f.createdAt || new Date().toISOString(),
            updatedAt: f.updatedAt || new Date().toISOString(),
            adminNotes: f.adminNotes,
          }));
          const total = res.data.total ?? mapped.length;
          const currPage = res.data.page ?? page;
          const limit = res.data.limit ?? pageSize;
          return { items: mapped, total, page: currPage, pageSize: limit };
        }
      }
    } catch (err) {
      console.error('Failed to fetch feedback from backend:', err);
    }

    return {
      items: [],
      total: 0,
      page,
      pageSize,
    };
  }

  public async updateFeedbackStatus(id: string, payload: UpdateFeedbackStatusPayload): Promise<FeedbackItem> {
    const res = await this.foundation.request<any>({
      url: `/admin/feedback/${id}/status`,
      method: 'PATCH',
      data: payload,
    });
    if (res.data) {
      this.foundation.showToast({ type: 'success', message: `Feedback status updated to ${payload.status}` });
      return res.data;
    }
    throw new Error('Failed to update feedback status');
  }

  public async deleteFeedback(id: string): Promise<boolean> {
    await this.foundation.request({
      url: `/admin/feedback/${id}`,
      method: 'DELETE',
    });
    this.foundation.showToast({ type: 'info', message: 'Feedback removed' });
    return true;
  }

  // ==========================================
  // Settings & Features
  // ==========================================

  public async getSettings(): Promise<SystemSettings> {
    try {
      const res = await this.foundation.request<any>({
        url: '/admin/settings',
        method: 'GET',
      });
      if (res.data) {
        const s = res.data.settings || res.data;
        const ff = res.data.featureFlags || [];
        return {
          appName: s.general?.siteName || s.appName || 'FriendlyTool AI Platform',
          supportEmail: s.general?.supportEmail || s.supportEmail || 'support@friendlytool.io',
          maxFileUploadSizeMB: Math.round((s.fileUpload?.maxUploadSize || 104857600) / (1024 * 1024)),
          defaultStorageProvider: s.fileUpload?.defaultProvider || 'gcs',
          maintenance: {
            enabled: !!s.maintenance?.enabled,
            message: s.maintenance?.message || '',
            allowedIPs: s.maintenance?.whitelistedIPs || [],
          },
          security: {
            maxLoginAttempts: s.security?.maxLoginAttempts || 5,
            sessionTimeoutMinutes: s.security?.sessionTimeoutMinutes || 120,
            require2FAForAdmins: !!s.security?.require2FAForAdmins,
            allowedCorsOrigins: s.security?.allowedCorsOrigins || [],
            rateLimitRequestsPerMin: s.rateLimit?.apiRateLimitPerMinute || 300,
          },
          email: {
            smtpHost: s.email?.smtpHost || '',
            smtpPort: s.email?.smtpPort || 587,
            senderEmail: s.email?.smtpSenderEmail || '',
            senderName: s.email?.smtpSenderName || '',
            enableAlertEmails: !!s.email?.enableSystemEmails,
          },
          featureFlags: Array.isArray(ff) ? ff : [],
        };
      }
    } catch (err) {
      console.error('Failed to fetch settings from backend:', err);
    }

    return {
      appName: 'FriendlyTool AI Platform',
      supportEmail: 'support@friendlytool.io',
      maxFileUploadSizeMB: 100,
      defaultStorageProvider: 'gcs',
      maintenance: { enabled: false, message: '', allowedIPs: [] },
      security: { maxLoginAttempts: 5, sessionTimeoutMinutes: 120, require2FAForAdmins: true, allowedCorsOrigins: [], rateLimitRequestsPerMin: 300 },
      email: { smtpHost: '', smtpPort: 587, senderEmail: '', senderName: '', enableAlertEmails: true },
      featureFlags: [],
    };
  }

  public async updateSettings(settings: Partial<SystemSettings>): Promise<SystemSettings> {
    const res = await this.foundation.request<any>({
      url: '/admin/settings',
      method: 'PATCH',
      data: settings,
    });
    if (res.data) {
      this.foundation.showToast({ type: 'success', message: 'System settings saved successfully' });
      return this.getSettings();
    }
    throw new Error('Failed to update settings');
  }

  public async toggleFeatureFlag(flagKey: string, enabled: boolean): Promise<SystemSettings> {
    await this.foundation.request<any>({
      url: '/admin/settings',
      method: 'PATCH',
      data: { featureFlags: [{ key: flagKey, enabled }] },
    });
    this.foundation.showToast({
      type: 'info',
      message: `Feature flag '${flagKey}' ${enabled ? 'enabled' : 'disabled'}`,
    });
    return this.getSettings();
  }

  public async setMaintenanceMode(enabled: boolean, message?: string): Promise<SystemSettings> {
    await this.foundation.request<any>({
      url: '/admin/settings/maintenance',
      method: 'POST',
      data: { enabled, message },
    });
    this.foundation.showToast({
      type: enabled ? 'warning' : 'success',
      message: `System maintenance mode ${enabled ? 'ACTIVATED' : 'Deactivated'}`,
    });
    return this.getSettings();
  }

  // ==========================================
  // Export Helper
  // ==========================================

  public async exportData<T extends Record<string, unknown>>(data: T[], options: ExportOptions): Promise<boolean> {
    if (!data || data.length === 0) {
      this.foundation.showToast({ type: 'warning', message: 'No records available to export' });
      return false;
    }

    const { fileName, format, selectedColumns } = options;
    const targetData = selectedColumns && selectedColumns.length > 0
      ? data.map(item => {
          const row: Record<string, unknown> = {};
          selectedColumns.forEach(col => { row[col] = item[col]; });
          return row;
        })
      : data;

    let blobContent: string;
    let mimeType: string;
    const fileExt = format === 'excel' ? 'xlsx' : format;

    if (format === 'json') {
      blobContent = JSON.stringify(targetData, null, 2);
      mimeType = 'application/json';
    } else if (format === 'csv' || format === 'excel') {
      const keys = Object.keys(targetData[0]);
      const headerRow = keys.join(',');
      const bodyRows = targetData.map(row => keys.map(k => {
        const val = row[k];
        return typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : String(val ?? '');
      }).join(','));
      blobContent = [headerRow, ...bodyRows].join('\n');
      mimeType = format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv';
    } else {
      blobContent = `=== FriendlyTool Admin Data Export ===\nGenerated: ${new Date().toISOString()}\nFilename: ${fileName}\nRecords: ${targetData.length}\n\n` +
        JSON.stringify(targetData, null, 2);
      mimeType = 'text/plain';
    }

    const blob = new Blob([blobContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}_export_${Date.now()}.${fileExt}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.foundation.showToast({ type: 'success', message: `Exported ${targetData.length} records to ${format.toUpperCase()}` });
    return true;
  }

  // ==========================================
  // Polling & Cache Control
  // ==========================================

  public startPolling(callback: () => void, intervalMs = 15000): () => void {
    const timer = setInterval(() => {
      callback();
    }, intervalMs);
    return () => clearInterval(timer);
  }

  public clearCache(): void {
    this.memoryCache.clear();
  }

  private getCache<T>(key: string): T | null {
    const entry = this.memoryCache.get(key);
    if (entry && Date.now() - entry.timestamp < this.cacheTTLMs) {
      return entry.data as T;
    }
    return null;
  }

  private setCache(key: string, data: unknown, ttl = this.cacheTTLMs): void {
    this.memoryCache.set(key, { timestamp: Date.now(), data });
    setTimeout(() => this.memoryCache.delete(key), ttl);
  }
}

export const adminService = AdminService.getInstance();
