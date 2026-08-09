import type { ReactNode } from 'react';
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

export interface IDashboardService {
  getOverview(): Promise<DashboardOverview>;
  getRecentFiles(limit?: number): Promise<RecentFileItem[]>;
  getRecentActivities(limit?: number): Promise<RecentActivityItem[]>;
  getUsageStatistics(timeRange?: TimeRangeFilter): Promise<UsageStatPoint[]>;
  getStorageBreakdown(): Promise<StorageBreakdownItem[]>;
  getToolShortcuts(): Promise<ToolShortcutItem[]>;
  toggleFavoriteTool(toolId: string): Promise<ToolShortcutItem[]>;
  getNotifications(): Promise<NotificationItem[]>;
  markNotificationRead(notificationId: string): Promise<NotificationItem[]>;
  markAllNotificationsRead(): Promise<NotificationItem[]>;
  getQueueStatus(): Promise<QueueStatusItem[]>;
  downloadFile(fileId: string, filename?: string): Promise<void>;
  searchDashboard(keyword: string): Promise<DashboardSearchResult>;
  refreshAllData(timeRange?: TimeRangeFilter): Promise<{
    overview: DashboardOverview;
    files: RecentFileItem[];
    activities: RecentActivityItem[];
    stats: UsageStatPoint[];
    storage: StorageBreakdownItem[];
    tools: ToolShortcutItem[];
    notifications: NotificationItem[];
    queue: QueueStatusItem[];
  }>;
}

export interface DashboardLayoutProps {
  children: ReactNode;
  activeNavItem?: string;
  onSearchChange?: (query: string) => void;
  unreadNotificationCount?: number;
}

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeNavItem: string;
  onSelectNavItem: (item: string) => void;
  queueCount?: number;
}

export interface TopbarProps {
  onToggleSidebar: () => void;
  searchKeyword: string;
  onSearchChange: (query: string) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  queueCount?: number;
}

export interface OverviewCardsProps {
  overview: DashboardOverview | null;
  isLoading: boolean;
}

export interface QuickActionsProps {
  onSelectTool?: (toolRoute: string) => void;
}

export interface RecentFilesProps {
  files: RecentFileItem[];
  isLoading: boolean;
  onDownloadFile: (fileId: string, filename?: string) => void;
  onViewAllFiles?: () => void;
  searchKeyword?: string;
}

export interface RecentActivitiesProps {
  activities: RecentActivityItem[];
  isLoading: boolean;
  onViewAllActivities?: () => void;
  searchKeyword?: string;
}

export interface UsageStatisticsProps {
  stats: UsageStatPoint[];
  isLoading: boolean;
  timeRange: TimeRangeFilter;
  onTimeRangeChange: (range: TimeRangeFilter) => void;
}

export interface StorageWidgetProps {
  breakdown: StorageBreakdownItem[];
  usedBytes: number;
  limitBytes: number;
  isLoading: boolean;
}

export interface ToolShortcutsProps {
  tools: ToolShortcutItem[];
  isLoading: boolean;
  onToggleFavorite: (toolId: string) => void;
  searchKeyword?: string;
}

export interface NotificationWidgetProps {
  notifications: NotificationItem[];
  isLoading: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  isOpen: boolean;
  onClose: () => void;
}
