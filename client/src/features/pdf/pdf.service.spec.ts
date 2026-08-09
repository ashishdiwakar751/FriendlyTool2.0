import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { pdfService } from './pdf.service.js';
import { appFoundationService } from '../../services/app.service.js';
import type { ProcessingProgress } from './pdf.types.js';

describe('PdfService', () => {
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
      const categories = pdfService.getCategories();
      expect(categories.length).toBeGreaterThan(0);
    });

    it('returns tools with favorite status from storage', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['merge']);
      const tools = await pdfService.getTools();
      expect(tools.find(t => t.id === 'merge')?.isFavorite).toBe(true);
      expect(tools.find(t => t.id === 'split')?.isFavorite).toBe(false);
    });

    it('filters tools by category', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue([]);
      const tools = await pdfService.getToolsByCategory('basic');
      expect(tools.length).toBeGreaterThan(0);
      expect(tools.every(t => t.category === 'basic')).toBe(true);
    });

    it('returns all tools if category is all', async () => {
      const allTools = await pdfService.getToolsByCategory('all');
      expect(allTools.length).toBeGreaterThan(10);
    });
  });

  describe('getFavoriteTools & toggleFavoriteTool', () => {
    it('returns favorite tools', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['merge', 'split']);
      const favs = await pdfService.getFavoriteTools();
      expect(favs).toHaveLength(2);
      expect(favs.map(f => f.id)).toEqual(['merge', 'split']);
    });

    it('toggles a tool to favorite', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['merge']);
      const storageSpy = vi.spyOn(appFoundationService, 'storage');
      
      const newFavs = await pdfService.toggleFavoriteTool('split');
      expect(newFavs).toContain('split');
      expect(newFavs).toContain('merge');
      expect(storageSpy).toHaveBeenCalledWith('friendly_pdf_favorites', newFavs, 'local');
    });

    it('toggles a tool to unfavorite', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(['merge', 'split']);
      const storageSpy = vi.spyOn(appFoundationService, 'storage');
      
      const newFavs = await pdfService.toggleFavoriteTool('merge');
      expect(newFavs).not.toContain('merge');
      expect(newFavs).toContain('split');
    });
  });

  describe('getRecentPdfFiles', () => {
    it('returns cached recent files', async () => {
      const mockRecents = [{ id: '1' }, { id: '2' }];
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(mockRecents);
      
      const res = await pdfService.getRecentPdfFiles();
      expect(res).toEqual(mockRecents);
    });

    it('returns fallback and stores them if none in cache', async () => {
      vi.spyOn(appFoundationService, 'storage').mockReturnValue(undefined);
      const res = await pdfService.getRecentPdfFiles();
      expect(res.length).toBeGreaterThan(0);
      expect(appFoundationService.storage).toHaveBeenCalledWith('friendly_pdf_recent_files', expect.any(Array), 'local');
    });
  });

  describe('uploadFiles', () => {
    it('transforms files to queue files and calls onProgress', async () => {
      const mockFile = new File([''], 'test.pdf', { type: 'application/pdf' });
      const onProgress = vi.fn();
      
      const queue = await pdfService.uploadFiles([mockFile], onProgress);
      expect(queue).toHaveLength(1);
      expect(queue[0].name).toBe('test.pdf');
      expect(queue[0].status).toBe('ready');
      expect(onProgress).toHaveBeenCalledWith(100);
    });
  });

  describe('processPdfJob', () => {
    it('simulates job processing and stores in recents', async () => {
      const queueFile: any = { size: 1000, name: 'input.pdf', pageCount: 1 };
      vi.spyOn(appFoundationService, 'storage').mockReturnValue([]);
      
      const result = await pdfService.processPdfJob('merge', [queueFile]);
      expect(result.status).toBe('success');
      expect(result.toolId).toBe('merge');
      expect(appFoundationService.storage).toHaveBeenCalledWith('friendly_pdf_recent_files', expect.any(Array), 'local');
    });
  });

  describe('pollJobStatus', () => {
    it('polls through stages and completes', async () => {
      const onUpdate = vi.fn();
      const promise = pdfService.pollJobStatus('job123', onUpdate);
      
      await vi.runAllTimersAsync();
      const result = await promise;
      
      expect(result.status).toBe('success');
      expect(result.jobId).toBe('job123');
      expect(onUpdate).toHaveBeenCalledTimes(6); // 6 stages
    });
  });

  describe('downloadResult & secureDownload', () => {
    it('creates a blob URL and simulates click', async () => {
      const mockClick = vi.fn();
      const mockAppend = vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      const mockRemove = vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      
      vi.spyOn(document, 'createElement').mockReturnValue({
        click: mockClick,
      } as any);

      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});

      await pdfService.downloadResult('http://test', 'test.pdf');
      
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
      expect(appFoundationService.showToast).toHaveBeenCalledWith('success', expect.stringContaining('downloaded successfully'));
    });

    it('shows toast for secure download', async () => {
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      // Spy on downloadResult to prevent full execution
      vi.spyOn(pdfService, 'downloadResult').mockResolvedValue();
      
      await pdfService.secureDownload('file123');
      expect(appFoundationService.showToast).toHaveBeenCalledWith('info', expect.stringContaining('Initializing encrypted'));
      expect(pdfService.downloadResult).toHaveBeenCalled();
    });
  });

  describe('cancelJob', () => {
    it('shows toast and returns true', async () => {
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});
      const res = await pdfService.cancelJob('job1');
      expect(res).toBe(true);
      expect(appFoundationService.showToast).toHaveBeenCalled();
    });
  });

  describe('searchTools', () => {
    it('returns tools matching query', async () => {
      const res = await pdfService.searchTools('merge');
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].name.toLowerCase()).toContain('merge');
    });

    it('returns all tools if query is empty', async () => {
      const all = await pdfService.searchTools('');
      const some = await pdfService.searchTools('   ');
      expect(all.length).toBeGreaterThan(10);
      expect(some.length).toBeGreaterThan(10);
    });
  });
});
