import type { ThemeMode } from '../../types/app.types.js';

export type TimeRangeFilter = 'daily' | 'weekly' | 'monthly';

export type FileStatus = 'completed' | 'processing' | 'failed' | 'queued';

export type ActivityStatus = 'success' | 'warning' | 'info' | 'error';

export type StorageCategory = 'PDF' | 'Image' | 'OCR' | 'AI' | 'Other';

export interface DashboardOverview {
  filesProcessed: number;
  filesProcessedTrendPercentage: number;
  storageUsedBytes: number;
  storageLimitBytes: number;
  downloadsCount: number;
  downloadsTrendPercentage: number;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  processingQueueCount: number;
  activeTasksCount: number;
  favoriteToolsCount: number;
}

export interface RecentFileItem {
  id: string;
  filename: string;
  fileSize: number;
  fileType: string;
  toolUsed: string;
  status: FileStatus;
  createdAt: string;
  downloadUrl?: string;
  thumbnailUrl?: string;
  originalName?: string;
}

export interface RecentActivityItem {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  status: ActivityStatus;
  iconName: string;
  targetId?: string;
  targetType?: string;
}

export interface UsageStatPoint {
  label: string;
  date: string;
  filesProcessed: number;
  storageUsedMB: number;
  aiCredits: number;
}

export interface StorageBreakdownItem {
  category: StorageCategory;
  bytesUsed: number;
  fileCount: number;
  percentage: number;
  color: string;
}

export interface ToolShortcutItem {
  id: string;
  name: string;
  category: 'pdf' | 'image' | 'ocr' | 'ai';
  description: string;
  icon: string;
  route: string;
  isFavorite: boolean;
  usageCount: number;
  badge?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: ActivityStatus;
  link?: string;
}

export interface QueueStatusItem {
  id: string;
  taskName: string;
  tool: string;
  progress: number;
  status: FileStatus;
  queuedAt: string;
}

export interface DashboardSearchResult {
  files: RecentFileItem[];
  activities: RecentActivityItem[];
  tools: ToolShortcutItem[];
}

export interface DashboardState {
  overview: DashboardOverview | null;
  recentFiles: RecentFileItem[];
  recentActivities: RecentActivityItem[];
  usageStats: UsageStatPoint[];
  storageBreakdown: StorageBreakdownItem[];
  toolShortcuts: ToolShortcutItem[];
  notifications: NotificationItem[];
  queueItems: QueueStatusItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  timeRange: TimeRangeFilter;
  themeMode: ThemeMode;
  searchKeyword: string;
  error: string | null;
}
