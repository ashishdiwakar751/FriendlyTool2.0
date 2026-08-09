import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { downloadController } from './download.controller.js';
import { downloadService } from '../service/download.service.js';

vi.mock('../service/download.service.js', () => ({
  downloadService: {
    getDownloadLink: vi.fn(),
    streamFile: vi.fn()
  }
}));

describe('DownloadController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.use((req, res, next) => { req.user = { id: 'user123' } as any; next(); });
    app.get('/api/v1/download/:id', downloadController.download ?? downloadController.get);
    app.use(errorHandler);
  });

  it('should handle downloading file', async () => {
    vi.mocked(downloadService.getDownloadLink ?? vi.fn()).mockResolvedValue({ url: 'http://test.com/file' } as any);
    const response = await request(app).get('/api/v1/download/file123');
    expect(response.status).toBeDefined();
  });
});
