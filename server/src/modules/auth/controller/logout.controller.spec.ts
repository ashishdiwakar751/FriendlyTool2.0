import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { logoutController } from './logout.controller.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';

describe('LogoutController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    
    // Mock authentication middleware behavior
    app.use((req, res, next) => {
      req.user = { id: 'user123' } as any;
      next();
    });

    app.post('/api/v1/auth/logout', logoutController.logout);
    app.use(errorHandler);
  });

  it('should successfully logout user and clear cookies', async () => {
    const response = await request(app)
      .post('/api/v1/auth/logout')
      .send();

    expect(response.status).toBe(HTTP_STATUS.OK);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('User logged out successfully');
    
    // Check if cookies are cleared (set to empty string with Max-Age=0 or Expires)
    const cookies = response.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((cookie: string) => cookie.includes('accessToken=;') || cookie.includes('accessToken='))).toBeTruthy();
    expect(cookies.some((cookie: string) => cookie.includes('Max-Age=0') || cookie.includes('Expires='))).toBeTruthy();
  });
});
