import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { aiService } from './ai.service.js';

// We need to mock localStorage directly
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value.toString(); },
    clear: () => { store = {}; },
    removeItem: (key: string) => { delete store[key]; }
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock
});

describe('AiService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    global.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getProviders & getModels', () => {
    it('returns providers', async () => {
      const providers = await aiService.getProviders();
      expect(providers.length).toBeGreaterThan(0);
      expect(providers.find(p => p.id === 'gemini')).toBeDefined();
    });

    it('returns models for provider', async () => {
      const models = await aiService.getModelsByProvider('gemini');
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].providerId).toBe('gemini');
    });

    it('returns empty array for unknown provider', async () => {
      const models = await aiService.getModelsByProvider('unknown' as any);
      expect(models).toEqual([]);
    });
  });

  describe('Conversations', () => {
    it('creates a new conversation', async () => {
      const conv = await aiService.createConversation('gemini-chat');
      expect(conv.id).toContain('conv_');
      expect(conv.toolId).toBe('gemini-chat');
      
      const convs = await aiService.getConversations();
      expect(convs).toHaveLength(1);
    });

    it('gets a conversation by id', async () => {
      const created = await aiService.createConversation('gemini-chat');
      const retrieved = await aiService.getConversationById(created.id);
      expect(retrieved?.id).toBe(created.id);
    });

    it('deletes a conversation', async () => {
      const created = await aiService.createConversation('gemini-chat');
      await aiService.deleteConversation(created.id);
      const retrieved = await aiService.getConversationById(created.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('sendMessageStream', () => {
    it('adds message and simulates stream', async () => {
      const conv = await aiService.createConversation('gemini-chat');
      const onChunk = vi.fn();
      
      const msg = await aiService.sendMessageStream(conv.id, 'hello world', undefined, undefined, onChunk);
      
      expect(msg.role).toBe('assistant');
      expect(msg.content.length).toBeGreaterThan(0);
      expect(onChunk).toHaveBeenCalled();
      
      const updatedConv = await aiService.getConversationById(conv.id);
      expect(updatedConv?.messages).toHaveLength(2); // user + assistant
    });
  });

  describe('processSingleTask', () => {
    it('processes single task and returns result', async () => {
      const result = await aiService.processSingleTask('translation', 'hello', undefined, { targetLanguage: 'French' });
      expect(result.success).toBe(true);
      expect(result.content).toContain('Translation Result');
    });
  });

  describe('exportMarkdown & downloadResponse', () => {
    it('creates download link for md format', () => {
      const mockClick = vi.fn();
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      vi.spyOn(document, 'createElement').mockReturnValue({ click: mockClick } as any);

      aiService.exportMarkdown('test', 'file');
      
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
    });
    
    it('creates download link for json format', () => {
      const mockClick = vi.fn();
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      vi.spyOn(document, 'createElement').mockReturnValue({ click: mockClick } as any);

      aiService.downloadResponse('test', 'file', 'json');
      
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
    });
  });
});
