import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, LayoutDashboard, Search } from 'lucide-react';
import Topbar from './Topbar.js';
import OverviewCards from './OverviewCards.js';
import QuickActions from './QuickActions.js';
import RecentFiles from './RecentFiles.js';
import RecentActivities from './RecentActivities.js';
import UsageStatistics from './UsageStatistics.js';
import StorageWidget from './StorageWidget.js';
import ToolShortcuts from './ToolShortcuts.js';
import DashboardWidgetErrorBoundary from './DashboardWidgetErrorBoundary.js';
import { dashboardService } from './dashboard.service.js';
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
} from './dashboard.types.js';

export const DashboardPage: React.FC<{ focusSection?: string }> = ({ focusSection }) => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [files, setFiles] = useState<RecentFileItem[]>([]);
  const [activities, setActivities] = useState<RecentActivityItem[]>([]);
  const [stats, setStats] = useState<UsageStatPoint[]>([]);
  const [storage, setStorage] = useState<StorageBreakdownItem[]>([]);
  const [tools, setTools] = useState<ToolShortcutItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [queue, setQueue] = useState<QueueStatusItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('weekly');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [, setSidebarOpen] = useState(false);

  const loadData = useCallback(async (range: TimeRangeFilter) => {
    setIsLoading(true);
    try {
      const [ovData, fileData, actData, statData, storData, toolData, notifData, queueData] =
        await Promise.all([
          dashboardService.getOverview(),
          dashboardService.getRecentFiles(),
          dashboardService.getRecentActivities(),
          dashboardService.getUsageStatistics(range),
          dashboardService.getStorageBreakdown(),
          dashboardService.getToolShortcuts(),
          dashboardService.getNotifications(),
          dashboardService.getQueueStatus(),
        ]);

      setOverview(ovData);
      setFiles(fileData || []);
      setActivities(actData || []);
      setStats(statData || []);
      setStorage(storData || []);
      setTools(toolData || []);
      setNotifications(notifData || []);
      setQueue(queueData || []);
    } catch (err) {
      console.error('[DashboardPage] Error loading data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(timeRange);
  }, [loadData, timeRange]);

  // Scroll to focused section when navigating from sidebar sub-routes
  useEffect(() => {
    if (focusSection && !isLoading) {
      const sectionMap: Record<string, string> = {
        history: 'dashboard-recent-files',
        analytics: 'dashboard-usage-stats',
        storage: 'dashboard-storage-widget',
      };
      const targetId = sectionMap[focusSection];
      if (targetId) {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }
  }, [focusSection, isLoading]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const refreshed = await dashboardService.refreshAllData(timeRange);
      setOverview(refreshed.overview);
      setFiles(refreshed.files || []);
      setActivities(refreshed.activities || []);
      setStats(refreshed.stats || []);
      setStorage(refreshed.storage || []);
      setTools(refreshed.tools || []);
      setNotifications(refreshed.notifications || []);
      setQueue(refreshed.queue || []);
    } catch (err) {
      console.error('[DashboardPage] Error refreshing data:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTimeRangeChange = (range: TimeRangeFilter) => {
    setTimeRange(range);
  };

  const handleDownloadFile = async (fileId: string, filename?: string) => {
    await dashboardService.downloadFile(fileId, filename);
  };

  const handleToggleFavorite = async (toolId: string) => {
    const updated = await dashboardService.toggleFavoriteTool(toolId);
    setTools(updated || []);
  };

  const handleMarkNotificationRead = async (id: string) => {
    const updated = await dashboardService.markNotificationRead(id);
    setNotifications(updated || []);
  };

  const handleMarkAllNotificationsRead = async () => {
    const updated = await dashboardService.markAllNotificationsRead();
    setNotifications(updated || []);
  };



  return (
    <>
      <DashboardWidgetErrorBoundary widgetName="Topbar">
        <Topbar
          onToggleSidebar={() => setSidebarOpen(true)}
          searchKeyword={searchKeyword}
          onSearchChange={(q) => setSearchKeyword(q)}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          queueCount={queue.length}
        />
      </DashboardWidgetErrorBoundary>

      <main className="flex-1 p-4 sm:p-8 space-y-6">
        {/* Page Title & Refresh Control */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <LayoutDashboard className="w-7 h-7 text-indigo-500" />
              User Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Monitor processing status, storage usage, activity history, and tool performance.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {searchKeyword && (
              <span className="text-xs bg-indigo-500/10 text-indigo-300 px-3 py-1.5 rounded-xl border border-indigo-500/20 flex items-center gap-1.5 font-medium">
                <Search className="w-3.5 h-3.5" /> Filtering: &quot;{searchKeyword}&quot;
              </span>
            )}

            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label={isRefreshing ? 'Refreshing dashboard data' : 'Refresh dashboard data'}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-2 transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>

        {/* 1. Overview Metric Cards */}
        <DashboardWidgetErrorBoundary widgetName="OverviewCards">
          <OverviewCards overview={overview} isLoading={isLoading} />
        </DashboardWidgetErrorBoundary>

        {/* 2. Quick Actions Section */}
        <DashboardWidgetErrorBoundary widgetName="QuickActions">
          <QuickActions
            onSelectTool={(route) => {
              navigate(route);
            }}
          />
        </DashboardWidgetErrorBoundary>

        {/* 3. Main Grid Row 1: Usage Statistics & Storage Widget */}
        <div id="dashboard-usage-stats" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <DashboardWidgetErrorBoundary widgetName="UsageStatistics">
              <UsageStatistics
                stats={stats}
                isLoading={isLoading}
                timeRange={timeRange}
                onTimeRangeChange={handleTimeRangeChange}
              />
            </DashboardWidgetErrorBoundary>
          </div>

          <div id="dashboard-storage-widget" className="lg:col-span-1">
            <DashboardWidgetErrorBoundary widgetName="StorageWidget">
              <StorageWidget
                breakdown={storage}
                usedBytes={overview?.storageUsedBytes || 0}
                limitBytes={overview?.storageLimitBytes || 10737418240}
                isLoading={isLoading}
              />
            </DashboardWidgetErrorBoundary>
          </div>
        </div>

        {/* 4. Main Grid Row 2: Recent Files & Recent Activities */}
        <div id="dashboard-recent-files" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DashboardWidgetErrorBoundary widgetName="RecentFiles">
            <RecentFiles
              files={files}
              isLoading={isLoading}
              onDownloadFile={handleDownloadFile}
              searchKeyword={searchKeyword}
            />
          </DashboardWidgetErrorBoundary>

          <DashboardWidgetErrorBoundary widgetName="RecentActivities">
            <RecentActivities
              activities={activities}
              isLoading={isLoading}
              searchKeyword={searchKeyword}
            />
          </DashboardWidgetErrorBoundary>
        </div>

        {/* 5. Tool Shortcuts Widget */}
        <DashboardWidgetErrorBoundary widgetName="ToolShortcuts">
          <ToolShortcuts
            tools={tools}
            isLoading={isLoading}
            onToggleFavorite={handleToggleFavorite}
            searchKeyword={searchKeyword}
          />
        </DashboardWidgetErrorBoundary>
      </main>
    </>
  );
};

export default DashboardPage;
