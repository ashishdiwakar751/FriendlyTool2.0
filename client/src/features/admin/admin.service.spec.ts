import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { adminService } from './admin.service.js';
import { appFoundationService } from '../../services/app.service.js';

describe('AdminService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
    adminService.clearCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getDashboardSummary', () => {
    it('returns dashboard summary and caches it', async () => {
      const mockData = { totalUsers: 10 };
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: mockData });
      
      const result = await adminService.getDashboardSummary();
      expect(result.totalUsers).toBe(10);
      
      // Call again to check cache
      const cachedResult = await adminService.getDashboardSummary();
      expect(cachedResult.totalUsers).toBe(10);
      expect(appFoundationService.request).toHaveBeenCalledTimes(1);
    });

    it('falls back to mock if API fails', async () => {
      vi.spyOn(appFoundationService, 'request').mockRejectedValue(new Error());
      const result = await adminService.getDashboardSummary();
      expect(result.totalUsers).toBeGreaterThan(0);
    });
  });

  describe('getUsers', () => {
    it('filters users by search', async () => {
      const result = await adminService.getUsers({ search: 'Alex' });
      expect(result.users.some(u => u.name.includes('Alex'))).toBe(true);
    });

    it('filters users by role', async () => {
      const result = await adminService.getUsers({ role: 'admin' });
      expect(result.users.every(u => u.role === 'admin')).toBe(true);
    });
  });

  describe('createUser & updateUser & deleteUser', () => {
    it('creates a user', async () => {
      vi.spyOn(appFoundationService, 'request').mockRejectedValue(new Error());
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});

      const user = await adminService.createUser({ name: 'Test User', email: 'test@example.com', role: 'user' });
      expect(user.name).toBe('Test User');
      
      const check = await adminService.getUserById(user.id);
      expect(check).toBeDefined();
    });

    it('updates a user', async () => {
      const result = await adminService.getUsers();
      const firstId = result.users[0].id;
      
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      const updated = await adminService.updateUser(firstId, { name: 'Updated Name' });
      expect(updated.name).toBe('Updated Name');
    });

    it('deletes a user', async () => {
      const result = await adminService.getUsers();
      const firstId = result.users[0].id;
      
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      const deleted = await adminService.deleteUser(firstId);
      expect(deleted).toBe(true);
      
      const check = await adminService.getUserById(firstId);
      expect(check).toBeNull();
    });
  });

  describe('getAuditLogs', () => {
    it('filters logs by severity', async () => {
      const result = await adminService.getAuditLogs({ severity: 'error' });
      expect(result.logs.every(l => l.severity === 'error')).toBe(true);
    });
  });

  describe('updateFeedbackStatus', () => {
    it('updates feedback status', async () => {
      const result = await adminService.getFeedback();
      const firstId = result.items[0].id;
      
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      const updated = await adminService.updateFeedbackStatus(firstId, { status: 'reviewed', adminNotes: 'Done' });
      
      expect(updated.status).toBe('reviewed');
      expect(updated.adminNotes).toBe('Done');
    });
  });

  describe('exportData', () => {
    it('creates download for CSV', async () => {
      const mockClick = vi.fn();
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      vi.spyOn(document, 'createElement').mockReturnValue({ click: mockClick } as any);
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});

      const res = await adminService.exportData([{ id: 1, name: 'Test' }], { format: 'csv', fileName: 'test' });
      
      expect(res).toBe(true);
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
    });

    it('returns false if no data', async () => {
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      const res = await adminService.exportData([], { format: 'csv', fileName: 'test' });
      expect(res).toBe(false);
    });
  });

  describe('startPolling', () => {
    it('starts interval', () => {
      vi.useFakeTimers();
      const cb = vi.fn();
      const stop = adminService.startPolling(cb, 1000);
      
      vi.advanceTimersByTime(2500);
      expect(cb).toHaveBeenCalledTimes(2);
      
      stop();
      vi.useRealTimers();
    });
  });
});
