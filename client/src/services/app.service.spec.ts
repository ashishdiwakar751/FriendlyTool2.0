import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { appFoundationService } from './app.service.js';

describe('AppFoundationService', () => {
  beforeEach(() => {
    appFoundationService.cleanup();
  });

  it('can initialize config', async () => {
    await appFoundationService.initialize({ appName: 'CustomApp' });
    const config = appFoundationService.getConfig();
    expect(config.appName).toBe('CustomApp');
  });

  it('handles loading state correctly', () => {
    const listener = vi.fn();
    const unsubscribe = appFoundationService.subscribeLoading(listener);
    
    appFoundationService.setLoading(true, 'task1', 'Loading task 1');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ isLoading: true, key: 'task1' }));
    
    appFoundationService.setLoading(false, 'task1');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ isLoading: false, key: 'task1' }));
    
    unsubscribe();
  });

  it('handles toast messages', () => {
    const listener = vi.fn();
    const unsubscribe = appFoundationService.subscribeToast(listener);
    
    appFoundationService.showToast('success', 'Operation successful');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ type: 'success', message: 'Operation successful' }));
    
    unsubscribe();
  });

  it('builds route correctly', () => {
    const route = appFoundationService.buildRoute('/users/:id/posts/:postId', { id: 1, postId: 2 });
    expect(route).toBe('/users/1/posts/2');
  });

  it('provides generic cache helper', () => {
    appFoundationService.cache('testKey', 'testVal');
    expect(appFoundationService.cache('testKey')).toBe('testVal');
  });

  it('provides generic storage helper', () => {
    appFoundationService.storage('testKey', 'testVal', 'local');
    expect(appFoundationService.storage('testKey', undefined, 'local')).toBe('testVal');
  });
});
