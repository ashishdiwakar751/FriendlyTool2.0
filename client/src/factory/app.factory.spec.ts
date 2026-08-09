import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DefaultApiProvider,
  DefaultStorageProvider,
  DefaultCacheProvider,
  DefaultThemeProvider,
  appFactory
} from './app.factory.js';

describe('App Factory & Providers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('DefaultApiProvider', () => {
    let provider: DefaultApiProvider;

    beforeEach(() => {
      provider = new DefaultApiProvider('http://test-api');
    });

    it('makes a GET request successfully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: { id: 1 } })
      });

      const res = await provider.request({ url: '/users/1' });
      expect(res).toEqual({ success: true, data: { id: 1 } });
      expect(global.fetch).toHaveBeenCalledWith('http://test-api/users/1', expect.any(Object));
    });

    it('throws on non-ok response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: async () => ({ message: 'User not found' })
      });

      await expect(provider.request({ url: '/missing' })).rejects.toThrow('User not found');
    });
  });

  describe('DefaultStorageProvider', () => {
    let provider: DefaultStorageProvider;

    beforeEach(() => {
      provider = new DefaultStorageProvider('test_');
      provider.clear('local');
      provider.clear('session');
    });

    it('sets and gets item locally', () => {
      provider.setItem('key', { name: 'test' }, 'local');
      const item = provider.getItem('key', 'local');
      expect(item).toEqual({ name: 'test' });
    });

    it('removes item', () => {
      provider.setItem('key', 'val', 'local');
      provider.removeItem('key', 'local');
      expect(provider.getItem('key', 'local')).toBeNull();
    });
  });

  describe('DefaultCacheProvider', () => {
    let provider: DefaultCacheProvider;

    beforeEach(() => {
      provider = new DefaultCacheProvider(1000);
    });

    it('sets and gets cache item', () => {
      provider.set('key', 'val');
      expect(provider.get('key')).toBe('val');
    });

    it('expires cache correctly', () => {
      vi.useFakeTimers();
      provider.set('key', 'val', 500);
      expect(provider.get('key')).toBe('val');
      vi.advanceTimersByTime(501);
      expect(provider.get('key')).toBeNull();
      vi.useRealTimers();
    });
  });

  describe('DefaultThemeProvider', () => {
    let provider: DefaultThemeProvider;

    beforeEach(() => {
      provider = new DefaultThemeProvider();
    });

    it('gets and sets theme', () => {
      provider.setTheme('dark');
      expect(provider.getTheme()).toBe('dark');
      
      const nextTheme = provider.toggleTheme();
      expect(nextTheme).toBe('light');
      expect(provider.getTheme()).toBe('light');
    });
  });

  describe('appFactory Singleton', () => {
    it('returns providers correctly', () => {
      expect(appFactory.getApiProvider()).toBeDefined();
      expect(appFactory.getStorageProvider()).toBeDefined();
      expect(appFactory.getCacheProvider()).toBeDefined();
      expect(appFactory.getThemeProvider()).toBeDefined();
    });
  });
});
