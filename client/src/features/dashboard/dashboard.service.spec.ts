import { describe, it, expect, beforeEach, vi } from 'vitest';
import { dashboardService } from './dashboard.service.js';
import { appFoundationService } from '../../services/app.service.js';

describe('DashboardService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getOverview', () => {
    it('returns cached overview if available', async () => {
      const mockOverview = { filesProcessed: 100 };
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockOverview);

      const result = await dashboardService.getOverview();
      expect(result).toEqual(mockOverview);
      expect(appFoundationService.cache).toHaveBeenCalledWith('dash_overview');
    });

    it('fetches overview from API and caches it', async () => {
      const mockOverview = { filesProcessed: 200 };
      vi.spyOn(appFoundationService, 'cache').mockReturnValueOnce(undefined).mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: mockOverview });

      const result = await dashboardService.getOverview();
      expect(result).toEqual(mockOverview);
      expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v1/history/stats/overview' }));
      expect(appFoundationService.cache).toHaveBeenCalledWith('dash_overview', mockOverview, expect.any(Number));
    });

    it('returns fallback data when API fails', async () => {
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockRejectedValue(new Error('Network error'));

      const result = await dashboardService.getOverview();
      expect(result.filesProcessed).toBe(0);
      expect(appFoundationService.cache).toHaveBeenCalledWith('dash_overview', expect.any(Object), expect.any(Number));
    });
  });

  describe('getRecentFiles', () => {
    it('returns cached files and respects limit', async () => {
      const mockFiles = [{ id: '1' }, { id: '2' }, { id: '3' }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockFiles);

      const result = await dashboardService.getRecentFiles(2);
      expect(result).toHaveLength(2);
    });

    it('fetches files from API', async () => {
      const mockFiles = [{ id: '1' }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: mockFiles });

      const result = await dashboardService.getRecentFiles(5);
      expect(result).toEqual(mockFiles);
      expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v1/history?limit=5&type=file' }));
    });
  });

  describe('getUsageStatistics', () => {
    it('returns fallback data based on time range if API fails', async () => {
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockRejectedValue(new Error('Error'));

      const daily = await dashboardService.getUsageStatistics('daily');
      expect(daily[0].date).toBe('Today');

      const monthly = await dashboardService.getUsageStatistics('monthly');
      expect(monthly[0].label).toBe('Jan');
    });
  });

  describe('toggleFavoriteTool', () => {
    it('toggles favorite status and updates cache', async () => {
      const mockTools = [{ id: 't1', isFavorite: false }, { id: 't2', isFavorite: true }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockTools);

      const result = await dashboardService.toggleFavoriteTool('t1');
      expect(result.find(t => t.id === 't1')?.isFavorite).toBe(true);
      expect(appFoundationService.cache).toHaveBeenCalledWith('dash_tools', result, expect.any(Number));
    });
  });

  describe('markNotificationRead', () => {
    it('marks a specific notification as read', async () => {
      const mockNotifs = [{ id: 'n1', read: false }, { id: 'n2', read: false }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockNotifs);

      const result = await dashboardService.markNotificationRead('n1');
      expect(result.find(n => n.id === 'n1')?.read).toBe(true);
      expect(result.find(n => n.id === 'n2')?.read).toBe(false);
    });

    it('marks all notifications as read', async () => {
      const mockNotifs = [{ id: 'n1', read: false }, { id: 'n2', read: false }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockNotifs);

      const result = await dashboardService.markAllNotificationsRead();
      expect(result.every(n => n.read)).toBe(true);
    });
  });

  describe('downloadFile', () => {
    it('calls appFoundationService.download with correct url', async () => {
      vi.spyOn(appFoundationService, 'download').mockResolvedValue(new Blob());
      await dashboardService.downloadFile('f1', 'test.pdf');
      expect(appFoundationService.download).toHaveBeenCalledWith('/api/v1/download/f1', 'test.pdf', { autoSave: true });
    });
  });

  describe('searchDashboard', () => {
    it('returns empty results for empty query', async () => {
      const result = await dashboardService.searchDashboard('   ');
      expect(result).toEqual({ files: [], activities: [], tools: [] });
    });

    it('filters files, activities, and tools based on query', async () => {
      vi.spyOn(appFoundationService, 'cache').mockImplementation((key) => {
        if (key === 'dash_recent_files') return [{ filename: 'test file', toolUsed: '', fileType: '' }];
        if (key === 'dash_activities') return [{ action: 'test activity', details: '' }];
        if (key === 'dash_tools') return [{ name: 'test tool', description: '', category: '' }];
        return undefined;
      });

      const result = await dashboardService.searchDashboard('test');
      expect(result.files).toHaveLength(1);
      expect(result.activities).toHaveLength(1);
      expect(result.tools).toHaveLength(1);
      
      const noMatch = await dashboardService.searchDashboard('xyz123');
      expect(noMatch.files).toHaveLength(0);
      expect(noMatch.activities).toHaveLength(0);
      expect(noMatch.tools).toHaveLength(0);
    });
  });

  describe('refreshAllData', () => {
    it('invalidates cache for all keys and refetches data', async () => {
      const cacheSpy = vi.spyOn(appFoundationService, 'cache');
      
      // We don't care about the return values, just that it doesn't crash
      cacheSpy.mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockRejectedValue(new Error());

      const result = await dashboardService.refreshAllData('weekly');
      
      // Should have cleared cache for all keys
      expect(cacheSpy).toHaveBeenCalledWith('dash_overview', undefined);
      expect(cacheSpy).toHaveBeenCalledWith('dash_recent_files', undefined);
      
      // Result should have all data parts (using fallbacks)
      expect(result).toHaveProperty('overview');
      expect(result).toHaveProperty('files');
      expect(result).toHaveProperty('activities');
    });
  });
});
