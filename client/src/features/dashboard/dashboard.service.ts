import { appFoundationService } from '../../services/app.service.js';
import { appFactory } from '../../factory/app.factory.js';
import type { IDashboardService } from './dashboard.interface.js';
import type {
  DashboardOverview,
  RecentFileItem,
  RecentActivityItem,
  UsageStatPoint,
  StorageBreakdownItem,
  ToolShortcutItem,
  NotificationItem,
  QueueStatusItem,
  TimeRangeFilter,
  DashboardSearchResult,
} from './dashboard.types.js';

const CACHE_KEYS = {
  OVERVIEW: 'dash_overview',
  RECENT_FILES: 'dash_recent_files',
  ACTIVITIES: 'dash_activities',
  STATS: 'dash_stats_',
  STORAGE: 'dash_storage',
  TOOLS: 'dash_tools',
  NOTIFICATIONS: 'dash_notifications',
  QUEUE: 'dash_queue',
} as const;

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

export class DashboardService implements IDashboardService {
  private static instance: DashboardService;

  public static getInstance(): DashboardService {
    if (!DashboardService.instance) {
      DashboardService.instance = new DashboardService();
    }
    return DashboardService.instance;
  }

  /**
   * Fetches user dashboard overview metrics.
   * Aggregates stats from backend history and file APIs.
   */
  public async getOverview(): Promise<DashboardOverview> {
    const cached = appFoundationService.cache<DashboardOverview>(CACHE_KEYS.OVERVIEW);
    if (cached) return cached;

    try {
      const response = await appFoundationService.request<DashboardOverview>({
        url: '/api/v1/history/stats/overview',
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && response.data) {
        appFoundationService.cache(CACHE_KEYS.OVERVIEW, response.data, CACHE_TTL_MS);
        return response.data;
      }
    } catch {
      // Return initial defaults when offline or before data exists
    }

    const fallback: DashboardOverview = {
      filesProcessed: 0,
      filesProcessedTrendPercentage: 0,
      storageUsedBytes: 0,
      storageLimitBytes: 10 * 1024 * 1024 * 1024,
      downloadsCount: 0,
      downloadsTrendPercentage: 0,
      aiCreditsUsed: 0,
      aiCreditsLimit: 1000,
      processingQueueCount: 0,
      activeTasksCount: 0,
      favoriteToolsCount: 4,
    };

    appFoundationService.cache(CACHE_KEYS.OVERVIEW, fallback, CACHE_TTL_MS);
    return fallback;
  }

  /**
   * Retrieves recent files processed by the user.
   */
  public async getRecentFiles(limit = 10): Promise<RecentFileItem[]> {
    const cached = appFoundationService.cache<RecentFileItem[]>(CACHE_KEYS.RECENT_FILES);
    if (cached) return cached.slice(0, limit);

    try {
      const response = await appFoundationService.request<any>({
        url: `/api/v1/history?limit=${limit}&type=file`,
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && response.data) {
        const rawList = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data.history)
            ? response.data.history
            : [];

        const mappedFiles: RecentFileItem[] = rawList.map((item: any) => ({
          id: item._id || item.id || 'file-0',
          filename: item.fileId?.originalName || item.filename || item.toolName || 'Document',
          fileSize: item.fileId?.size || item.fileSize || 0,
          fileType: item.fileId?.mimeType?.includes('pdf')
            ? 'pdf'
            : item.fileId?.mimeType?.includes('image')
              ? 'image'
              : (item.fileType || 'doc'),
          toolUsed: item.toolName || item.toolUsed || 'Tool Operation',
          status: item.status === 'completed' ? 'completed' : item.status === 'failed' ? 'failed' : 'processing',
          createdAt: item.createdAt || new Date().toISOString(),
          downloadUrl: `/api/v1/download/${item.fileId?._id || item._id || item.id}`,
        }));

        appFoundationService.cache(CACHE_KEYS.RECENT_FILES, mappedFiles, CACHE_TTL_MS);
        return mappedFiles.slice(0, limit);
      }
    } catch {
      // Empty array default
    }

    return [];
  }

  /**
   * Retrieves recent user activities and history audit items.
   */
  public async getRecentActivities(limit = 10): Promise<RecentActivityItem[]> {
    const cached = appFoundationService.cache<RecentActivityItem[]>(CACHE_KEYS.ACTIVITIES);
    if (cached) return cached.slice(0, limit);

    try {
      const response = await appFoundationService.request<RecentActivityItem[]>({
        url: `/api/v1/history/activities?limit=${limit}`,
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && Array.isArray(response.data)) {
        appFoundationService.cache(CACHE_KEYS.ACTIVITIES, response.data, CACHE_TTL_MS);
        return response.data;
      }
    } catch {
      // Fallback
    }

    return [];
  }

  /**
   * Loads time-series usage statistics for charts (daily, weekly, monthly).
   */
  public async getUsageStatistics(timeRange: TimeRangeFilter = 'weekly'): Promise<UsageStatPoint[]> {
    const key = `${CACHE_KEYS.STATS}${timeRange}`;
    const cached = appFoundationService.cache<UsageStatPoint[]>(key);
    if (cached) return cached;

    try {
      const response = await appFoundationService.request<UsageStatPoint[]>({
        url: `/api/v1/history/stats/usage?range=${timeRange}`,
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && Array.isArray(response.data)) {
        appFoundationService.cache(key, response.data, CACHE_TTL_MS);
        return response.data;
      }
    } catch {
      // Fallback data
    }

    let fallback: UsageStatPoint[] = [];
    if (timeRange === 'daily') {
      fallback = [
        { label: '00:00', date: 'Today', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: '04:00', date: 'Today', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: '08:00', date: 'Today', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: '12:00', date: 'Today', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: '16:00', date: 'Today', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: '20:00', date: 'Today', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
      ];
    } else if (timeRange === 'monthly') {
      fallback = [
        { label: 'Jan', date: '2026-01', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Feb', date: '2026-02', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Mar', date: '2026-03', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Apr', date: '2026-04', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'May', date: '2026-05', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Jun', date: '2026-06', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Jul', date: '2026-07', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
      ];
    } else {
      fallback = [
        { label: 'Mon', date: '2026-07-28', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Tue', date: '2026-07-29', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Wed', date: '2026-07-30', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Thu', date: '2026-07-31', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Fri', date: '2026-08-01', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Sat', date: '2026-08-02', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
        { label: 'Sun', date: '2026-08-03', filesProcessed: 0, storageUsedMB: 0, aiCredits: 0 },
      ];
    }

    appFoundationService.cache(key, fallback, CACHE_TTL_MS);
    return fallback;
  }

  /**
   * Retrieves category storage usage breakdown.
   */
  public async getStorageBreakdown(): Promise<StorageBreakdownItem[]> {
    const cached = appFoundationService.cache<StorageBreakdownItem[]>(CACHE_KEYS.STORAGE);
    if (cached) return cached;

    try {
      const response = await appFoundationService.request<StorageBreakdownItem[]>({
        url: '/api/v1/history/stats/storage',
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && Array.isArray(response.data)) {
        appFoundationService.cache(CACHE_KEYS.STORAGE, response.data, CACHE_TTL_MS);
        return response.data;
      }
    } catch {
      // Fallback
    }

    const fallback: StorageBreakdownItem[] = [
      { category: 'PDF', bytesUsed: 0, fileCount: 0, percentage: 0, color: '#6366f1' },
      { category: 'Image', bytesUsed: 0, fileCount: 0, percentage: 0, color: '#ec4899' },
      { category: 'OCR', bytesUsed: 0, fileCount: 0, percentage: 0, color: '#10b981' },
      { category: 'AI', bytesUsed: 0, fileCount: 0, percentage: 0, color: '#8b5cf6' },
      { category: 'Other', bytesUsed: 0, fileCount: 0, percentage: 0, color: '#64748b' },
    ];

    appFoundationService.cache(CACHE_KEYS.STORAGE, fallback, CACHE_TTL_MS);
    return fallback;
  }

  /**
   * Retrieves list of tool shortcuts and favorite tools.
   */
  public async getToolShortcuts(): Promise<ToolShortcutItem[]> {
    const cached = appFoundationService.cache<ToolShortcutItem[]>(CACHE_KEYS.TOOLS);
    if (cached) return cached;

    try {
      const response = await appFoundationService.request<ToolShortcutItem[]>({
        url: '/api/v1/history/tools',
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && Array.isArray(response.data)) {
        appFoundationService.cache(CACHE_KEYS.TOOLS, response.data, CACHE_TTL_MS);
        return response.data;
      }
    } catch {
      // Fallback
    }

    const fallback: ToolShortcutItem[] = [
      {
        id: 'tool-pdf-compress',
        name: 'Compress PDF',
        category: 'pdf',
        description: 'Shrink PDF file sizes up to 90% without quality loss',
        icon: 'FileArchive',
        route: '/pdf',
        isFavorite: true,
        usageCount: 0,
        badge: 'Popular',
      },
      {
        id: 'tool-ai-ocr',
        name: 'AI OCR Extractor',
        category: 'ocr',
        description: 'Extract multi-lingual text from images & scanned documents',
        icon: 'ScanText',
        route: '/ai',
        isFavorite: true,
        usageCount: 0,
        badge: 'AI Powered',
      },
      {
        id: 'tool-ai-summary',
        name: 'Document Summarizer',
        category: 'ai',
        description: 'Generate instant key insights & summaries from long docs',
        icon: 'Sparkles',
        route: '/ai',
        isFavorite: true,
        usageCount: 0,
        badge: 'Fast',
      },
      {
        id: 'tool-pdf-merge',
        name: 'Merge PDF',
        category: 'pdf',
        description: 'Combine multiple PDF documents into a single file',
        icon: 'Merge',
        route: '/pdf',
        isFavorite: true,
        usageCount: 0,
      },
      {
        id: 'tool-image-convert',
        name: 'Image Converter',
        category: 'image',
        description: 'Convert between PNG, JPG, WebP, SVG and HEIC formats',
        icon: 'Image',
        route: '/image',
        isFavorite: false,
        usageCount: 0,
      },
      {
        id: 'tool-ai-translate',
        name: 'AI Translator',
        category: 'ai',
        description: 'Context-aware document translation in 50+ languages',
        icon: 'Languages',
        route: '/ai',
        isFavorite: false,
        usageCount: 0,
      },
    ];

    appFoundationService.cache(CACHE_KEYS.TOOLS, fallback, CACHE_TTL_MS);
    return fallback;
  }

  /**
   * Toggles favorite status of a tool.
   */
  public async toggleFavoriteTool(toolId: string): Promise<ToolShortcutItem[]> {
    const tools = await this.getToolShortcuts();
    const updated = tools.map((tool) =>
      tool.id === toolId ? { ...tool, isFavorite: !tool.isFavorite } : tool
    );
    appFoundationService.cache(CACHE_KEYS.TOOLS, updated, CACHE_TTL_MS);
    return updated;
  }

  /**
   * Retrieves active user notifications.
   */
  public async getNotifications(): Promise<NotificationItem[]> {
    const cached = appFoundationService.cache<NotificationItem[]>(CACHE_KEYS.NOTIFICATIONS);
    if (cached) return cached;

    try {
      const response = await appFoundationService.request<any>({
        url: '/api/v1/notification/in-app',
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && response.data) {
        const rawList = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data.items)
            ? response.data.items
            : [];

        const mapped: NotificationItem[] = rawList.map((n: any) => ({
          id: n._id || n.id,
          title: n.title || 'Notification',
          message: n.message || n.body || '',
          timestamp: n.createdAt || new Date().toISOString(),
          read: n.isRead ?? n.read ?? false,
          type: n.type || 'info',
          link: n.link,
        }));

        appFoundationService.cache(CACHE_KEYS.NOTIFICATIONS, mapped, CACHE_TTL_MS);
        return mapped;
      }
    } catch {
      // Fallback
    }

    return [];
  }

  /**
   * Marks a notification as read.
   */
  public async markNotificationRead(notificationId: string): Promise<NotificationItem[]> {
    try {
      await appFoundationService.request({
        url: `/api/v1/notification/in-app/${notificationId}/read`,
        method: 'PATCH',
        withCredentials: true,
      });
    } catch {
      // Proceed to update local cache
    }

    const cacheProvider = appFactory.getCacheProvider();
    cacheProvider.delete(CACHE_KEYS.NOTIFICATIONS);
    return this.getNotifications();
  }

  /**
   * Marks all notifications as read.
   */
  public async markAllNotificationsRead(): Promise<NotificationItem[]> {
    try {
      await appFoundationService.request({
        url: '/api/v1/notification/in-app/read-all',
        method: 'PATCH',
        withCredentials: true,
      });
    } catch {
      // Proceed to update local cache
    }

    const cacheProvider = appFactory.getCacheProvider();
    cacheProvider.delete(CACHE_KEYS.NOTIFICATIONS);
    return this.getNotifications();
  }

  /**
   * Retrieves active task processing queue items.
   */
  public async getQueueStatus(): Promise<QueueStatusItem[]> {
    const cached = appFoundationService.cache<QueueStatusItem[]>(CACHE_KEYS.QUEUE);
    if (cached) return cached;

    try {
      const response = await appFoundationService.request<QueueStatusItem[]>({
        url: '/api/v1/history/queue',
        method: 'GET',
        withCredentials: true,
      });

      if (response.success && Array.isArray(response.data)) {
        appFoundationService.cache(CACHE_KEYS.QUEUE, response.data, CACHE_TTL_MS);
        return response.data;
      }
    } catch {
      // Fallback
    }

    return [];
  }


  /**
   * Triggers download of a user file using appFoundationService download abstraction.
   * autoSave:true is required so the browser triggers the save-file dialog.
   */
  public async downloadFile(fileId: string, filename?: string): Promise<void> {
    const downloadUrl = `/api/v1/download/${fileId}`;
    await appFoundationService.download(downloadUrl, filename || `file-${fileId}`, { autoSave: true });
  }

  /**
   * Searches across dashboard files, activities, and tools.
   */
  public async searchDashboard(keyword: string): Promise<DashboardSearchResult> {
    const q = keyword.toLowerCase().trim();
    if (!q) {
      return { files: [], activities: [], tools: [] };
    }

    const [files, activities, tools] = await Promise.all([
      this.getRecentFiles(50),
      this.getRecentActivities(50),
      this.getToolShortcuts(),
    ]);

    return {
      files: files.filter(
        (f) =>
          f.filename.toLowerCase().includes(q) ||
          f.toolUsed.toLowerCase().includes(q) ||
          f.fileType.toLowerCase().includes(q)
      ),
      activities: activities.filter(
        (a) =>
          a.action.toLowerCase().includes(q) ||
          a.details.toLowerCase().includes(q)
      ),
      tools: tools.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      ),
    };
  }

  /**
   * Refreshes all dashboard dataset in parallel (invalidates cache).
   */
  public async refreshAllData(timeRange: TimeRangeFilter = 'weekly') {
    // Use the cache provider's delete() directly — passing undefined to cache()
    // enters the GET branch, not a delete, so cache was never actually cleared.
    const cacheProvider = appFactory.getCacheProvider();
    cacheProvider.delete(CACHE_KEYS.OVERVIEW);
    cacheProvider.delete(CACHE_KEYS.RECENT_FILES);
    cacheProvider.delete(CACHE_KEYS.ACTIVITIES);
    cacheProvider.delete(`${CACHE_KEYS.STATS}${timeRange}`);
    cacheProvider.delete(CACHE_KEYS.STORAGE);
    cacheProvider.delete(CACHE_KEYS.TOOLS);
    cacheProvider.delete(CACHE_KEYS.NOTIFICATIONS);
    cacheProvider.delete(CACHE_KEYS.QUEUE);

    const [overview, files, activities, stats, storage, tools, notifications, queue] = await Promise.all([
      this.getOverview(),
      this.getRecentFiles(),
      this.getRecentActivities(),
      this.getUsageStatistics(timeRange),
      this.getStorageBreakdown(),
      this.getToolShortcuts(),
      this.getNotifications(),
      this.getQueueStatus(),
    ]);

    return { overview, files, activities, stats, storage, tools, notifications, queue };
  }
}

export const dashboardService = DashboardService.getInstance();
