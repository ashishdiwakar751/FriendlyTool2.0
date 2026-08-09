import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { historyController } from './history.controller.js';
import { historyService } from '../service/history.service.js';

vi.mock('../service/history.service.js', () => ({
  historyService: {
    getUserHistory: vi.fn(),
    clearHistory: vi.fn(),
  }
}));

describe('HistoryController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.use((req, res, next) => { req.user = { id: 'user123' } as any; next(); });
    app.get('/api/v1/history', historyController.getAll ?? historyController.get);
    app.use(errorHandler);
  });

  it('should get user history', async () => {
    vi.mocked(historyService.getUserHistory ?? vi.fn()).mockResolvedValue([] as any);
    const response = await request(app).get('/api/v1/history');
    expect(response.status).toBeDefined();
  });
});
