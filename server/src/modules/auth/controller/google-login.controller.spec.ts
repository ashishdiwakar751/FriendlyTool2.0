import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { googleLoginController } from './google-login.controller.js';
import { googleLoginService } from '../service/google-login.service.js';

vi.mock('../service/google-login.service.js', () => ({
  googleLoginService: {
    getGoogleLoginUrl: vi.fn(),
    handleCallback: vi.fn()
  }
}));

describe('GoogleLoginController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    app.get('/api/v1/auth/google', googleLoginController.initiateGoogleLogin);
    app.use(errorHandler);
  });

  it('should generate google login url', async () => {
    vi.mocked(googleLoginService.getGoogleLoginUrl ?? vi.fn()).mockReturnValue({ url: 'http://auth', state: 'state', codeVerifier: 'verifier' } as any);
    const response = await request(app).get('/api/v1/auth/google');
    expect(response.status).toBe(HTTP_STATUS.OK);
  });
});
