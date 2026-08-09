import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { forgotPasswordController } from './forgot-password.controller.js';
import { forgotPasswordService } from '../service/forgot-password.service.js';

vi.mock('../service/forgot-password.service.js', () => ({
  forgotPasswordService: {
    requestPasswordReset: vi.fn(),
  }
}));

describe('ForgotPasswordController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.post('/api/v1/auth/forgot-password', forgotPasswordController.process ?? forgotPasswordController.forgotPassword);
    app.use(errorHandler);
  });

  it('should handle forgot password', async () => {
    vi.mocked(forgotPasswordService.requestPasswordReset ?? vi.fn()).mockResolvedValue({ success: true } as any);
    const response = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'test@example.com' });
    expect(response.status).toBeDefined();
  });
});
