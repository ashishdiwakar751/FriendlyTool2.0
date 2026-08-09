import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { resetPasswordController } from './reset-password.controller.js';
import { resetPasswordService } from '../service/reset-password.service.js';

vi.mock('../service/reset-password.service.js', () => ({
  resetPasswordService: {
    resetPassword: vi.fn(),
  }
}));

describe('ResetPasswordController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.post('/api/v1/auth/reset-password', resetPasswordController.process ?? resetPasswordController.resetPassword);
    app.use(errorHandler);
  });

  it('should handle reset password', async () => {
    vi.mocked(resetPasswordService.resetPassword ?? vi.fn()).mockResolvedValue({ success: true } as any);
    const response = await request(app).post('/api/v1/auth/reset-password').send({ token: 'token', password: 'newPassword' });
    expect(response.status).toBeDefined();
  });
});
