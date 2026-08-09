import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../constants/httpStatusCodes.js';
import { healthController } from './health.controller.js';

describe('HealthController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.get('/api/v1/health', healthController.check);
  });

  it('should return health status', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(HTTP_STATUS.OK);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toContain('healthy');
  });
});
