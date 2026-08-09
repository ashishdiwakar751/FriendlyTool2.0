import { describe, it, expect, beforeEach, vi } from 'vitest';
import { profileService } from './profile.service.js';
import { appFoundationService } from '../../services/app.service.js';

describe('ProfileService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getProfile', () => {
    it('returns cached profile if available', async () => {
      const mockProfile = { id: 'test' };
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockProfile);
      
      const result = await profileService.getProfile();
      expect(result).toEqual(mockProfile);
    });

    it('fetches from API', async () => {
      const mockProfile = { id: 'api_test' };
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: mockProfile });
      
      const result = await profileService.getProfile();
      expect(result).toEqual(mockProfile);
      expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v1/auth/me' }));
    });
  });

  describe('updateProfile', () => {
    it('calls API and returns updated data', async () => {
      const mockProfile = { id: 'test', name: 'Updated' };
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: mockProfile });
      const cacheSpy = vi.spyOn(appFoundationService, 'cache');
      
      const result = await profileService.updateProfile({ name: 'Updated' });
      expect(result).toEqual(mockProfile);
      expect(cacheSpy).toHaveBeenCalledWith('profile_user_data', mockProfile, expect.any(Number));
    });
  });

  describe('uploadAvatar', () => {
    it('calls API upload and returns url', async () => {
      const file = new File([''], 'test.png');
      vi.spyOn(appFoundationService, 'upload').mockResolvedValue({ success: true, data: { avatarUrl: 'http://new.jpg' } });
      
      vi.spyOn(profileService, 'getProfile').mockResolvedValue({ id: 'test' } as any);
      const cacheSpy = vi.spyOn(appFoundationService, 'cache');
      
      const result = await profileService.uploadAvatar(file);
      expect(result.avatarUrl).toBe('http://new.jpg');
      expect(cacheSpy).toHaveBeenCalledWith('profile_user_data', { id: 'test', avatarUrl: 'http://new.jpg' }, expect.any(Number));
    });
  });

  describe('toggle2FA', () => {
    it('enables 2FA and updates cache', async () => {
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: { secret: 'SEC' } });
      vi.spyOn(profileService, 'getProfile').mockResolvedValue({ id: 'test' } as any);
      
      const cacheSpy = vi.spyOn(appFoundationService, 'cache');
      
      const res = await profileService.toggle2FA(true);
      expect(res.success).toBe(true);
      expect(res.secret).toBe('SEC');
      expect(cacheSpy).toHaveBeenCalledWith('profile_user_data', { id: 'test', twoFactorEnabled: true }, expect.any(Number));
    });
  });

  describe('createApiKey', () => {
    it('creates API key and prepends to cache', async () => {
      vi.spyOn(appFoundationService, 'cache').mockReturnValue([]);
      
      const res = await profileService.createApiKey({ name: 'Test Key', scopes: ['read'] });
      expect(res.keyItem.name).toBe('Test Key');
      expect(res.secretKey).toContain('ft_secret_');
    });
  });

  describe('getUsageHistory', () => {
    it('filters by search and category', async () => {
      const res = await profileService.getUsageHistory({ search: 'pdf', category: 'pdf' });
      expect(res.items.every(i => i.category === 'pdf')).toBe(true);
    });
  });
});
