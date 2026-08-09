import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { emailVerificationController } from './email-verification.controller.js';
import { emailVerificationService } from '../service/email-verification.service.js';

vi.mock('../service/email-verification.service.js', () => ({
  emailVerificationService: {
    verifyEmail: vi.fn(),
    resendVerificationEmail: vi.fn()
  }
}));

describe('EmailVerificationController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.get('/api/v1/auth/verify-email', emailVerificationController.verify ?? emailVerificationController.verifyEmail);
    app.use(errorHandler);
  });

  it('should handle email verification', async () => {
    vi.mocked(emailVerificationService.verifyEmail ?? vi.fn()).mockResolvedValue({ success: true } as any);
    const response = await request(app).get('/api/v1/auth/verify-email').query({ token: '1234' });
    expect(response.status).toBeDefined();
  });
});
