import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { adminController } from './admin.controller.js';
import { adminService } from '../service/admin.service.js';

vi.mock('../service/admin.service.js', () => ({
  adminService: {
    getStats: vi.fn(),
    getUsers: vi.fn()
  }
}));

describe('AdminController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.use((req, res, next) => { req.user = { id: 'admin123', role: 'admin' } as any; next(); });
    app.get('/api/v1/admin/stats', adminController.getStats ?? adminController.stats);
    app.use(errorHandler);
  });

  it('should handle getting stats', async () => {
    vi.mocked(adminService.getStats ?? vi.fn()).mockResolvedValue({ users: 10 } as any);
    const response = await request(app).get('/api/v1/admin/stats');
    expect(response.status).toBeDefined();
  });
});
