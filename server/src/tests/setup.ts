import { beforeAll, afterAll, afterEach, vi } from 'vitest';

// Mock all external systems here
beforeAll(() => {
  // Mock external APIs, database connections, storage providers etc.
  vi.mock('mongoose', async (importOriginal) => {
    const actual = await importOriginal();
    return {
      ...(actual as any),
      connect: vi.fn().mockResolvedValue(true),
      disconnect: vi.fn().mockResolvedValue(true),
      connection: {
        readyState: 1,
        close: vi.fn(),
      }
    };
  });
  
  // Mock Cloudinary
  vi.mock('cloudinary', () => ({
    v2: {
      config: vi.fn(),
      uploader: {
        upload: vi.fn().mockResolvedValue({ secure_url: 'https://mock.url', public_id: 'mock_id' }),
        destroy: vi.fn().mockResolvedValue({ result: 'ok' })
      }
    }
  }));
});

afterEach(() => {
  vi.clearAllMocks();
});

afterAll(() => {
  vi.restoreAllMocks();
});
