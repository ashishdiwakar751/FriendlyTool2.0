import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { imageService } from './image.service.js';
import { appFoundationService } from '../../services/app.service.js';

describe('ImageService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getCategories & getTools', () => {
    it('returns categories', () => {
      const categories = imageService.getCategories();
      expect(categories.length).toBeGreaterThan(0);
    });

    it('returns tools with favorite status from storage', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['compress']);
      const tools = await imageService.getTools();
      expect(tools.find(t => t.id === 'compress')?.isFavorite).toBe(true);
      expect(tools.find(t => t.id === 'resize')?.isFavorite).toBe(false);
    });

    it('filters tools by category', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue([]);
      const tools = await imageService.getToolsByCategory('basic');
      expect(tools.length).toBeGreaterThan(0);
      expect(tools.every(t => t.category === 'basic')).toBe(true);
    });

    it('returns all tools if category is all', async () => {
      const allTools = await imageService.getToolsByCategory('all');
      expect(allTools.length).toBeGreaterThan(5);
    });
  });

  describe('getFavoriteTools & toggleFavoriteTool', () => {
    it('returns favorite tools', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['compress', 'resize']);
      const favs = await imageService.getFavoriteTools();
      expect(favs).toHaveLength(2);
    });

    it('toggles a tool to favorite', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['compress']);
      const storageSpy = vi.spyOn(appFoundationService, 'storage');
      
      const newFavs = await imageService.toggleFavoriteTool('resize');
      expect(newFavs).toContain('resize');
      expect(newFavs).toContain('compress');
      expect(storageSpy).toHaveBeenCalledWith('friendly_image_favorites', newFavs, 'local');
    });
  });

  describe('getRecentImageFiles', () => {
    it('returns cached recent files', async () => {
      const mockRecents = [{ id: '1' }, { id: '2' }];
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(mockRecents);
      
      const res = await imageService.getRecentImageFiles();
      expect(res).toEqual(mockRecents);
    });

    it('returns fallback and stores them if none in cache', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(undefined);
      const res = await imageService.getRecentImageFiles();
      expect(res.length).toBeGreaterThan(0);
      expect(appFoundationService.storage).toHaveBeenCalledWith('friendly_image_recent_files', expect.any(Array), 'local');
    });
  });

  describe('uploadFiles', () => {
    it('transforms files to queue files and calls onProgress', async () => {
      const mockFile = new File([''], 'test.png', { type: 'image/png' });
      const onProgress = vi.fn();
      
      const queue = await imageService.uploadFiles([mockFile], onProgress);
      expect(queue).toHaveLength(1);
      expect(queue[0].name).toBe('test.png');
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(onProgress).toHaveBeenCalledWith(100);
    });
  });

  describe('processImageJob', () => {
    it('simulates job processing and stores in recents', async () => {
      const queueFile: any = { size: 1000, name: 'input.png', type: 'image/png' };
      vi.spyOn(appFoundationService, 'storage').mockReturnValue([]);
      
      const result = await imageService.processImageJob('compress', [queueFile]);
      expect(result.status).toBe('success');
      expect(result.toolId).toBe('compress');
      expect(appFoundationService.storage).toHaveBeenCalledWith('friendly_image_recent_files', expect.any(Array), 'local');
    });
  });

  describe('pollJobStatus', () => {
    it('polls through stages and completes', async () => {
      const onUpdate = vi.fn();
      const promise = imageService.pollJobStatus('job123', onUpdate);
      
      await vi.runAllTimersAsync();
      const result = await promise;
      
      expect(result.status).toBe('success');
      expect(result.jobId).toBe('job123');
      expect(onUpdate).toHaveBeenCalledTimes(6);
    });
  });

  describe('downloadResult & secureDownload', () => {
    it('creates a blob URL and simulates click', async () => {
      const mockClick = vi.fn();
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      
      vi.spyOn(document, 'createElement').mockReturnValue({
        click: mockClick,
      } as any);

      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});

      await imageService.downloadResult('http://test', 'test.png');
      
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
    });

    it('shows toast for secure download', async () => {
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      vi.spyOn(imageService, 'downloadResult').mockResolvedValue();
      
      await imageService.secureDownload('file123');
      expect(appFoundationService.showToast).toHaveBeenCalledWith('info', expect.stringContaining('encrypted download stream'));
    });
  });

  describe('cancelJob', () => {
    it('shows toast and returns true', async () => {
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      const res = await imageService.cancelJob('job1');
      expect(res).toBe(true);
    });
  });

  describe('searchTools', () => {
    it('returns tools matching query', async () => {
      const res = await imageService.searchTools('resize');
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].name.toLowerCase()).toContain('resize');
    });
  });
});
