import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { meController } from './me.controller.js';
import { meService } from '../service/me.service.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { globalErrorHandler } from '../../../middlewares/error.middleware.js';

vi.mock('../service/me.service.js', () => ({
  meService: {
    getAuthenticatedUser: vi.fn(),
  },
}));

describe('MeController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();

    app = express();
    app.use(express.json());
    
    // Simulate auth middleware setting req.user
    app.use((req, _res, next) => {
      if (req.headers.authorization === 'Bearer valid-token') {
        req.user = {
          id: 'user123',
          email: 'test@example.com',
          role: 'user',
          status: 'active',
          isVerified: true,
          isPremium: false,
        };
      }
      next();
    });

    app.get('/api/v1/auth/me', meController.getMe);
    app.use(globalErrorHandler);
  });

  const mockUserData = {
    id: 'user123',
    name: 'Test User',
    email: 'test@example.com',
    role: 'user',
    status: 'active',
    isVerified: true,
    isPremium: false,
    loginProvider: 'google',
    profileImage: 'https://example.com/avatar.jpg',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it('should successfully return authenticated user details when authenticated', async () => {
    vi.mocked(meService.getAuthenticatedUser).mockResolvedValue(mockUserData as any);

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(HTTP_STATUS.OK);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Authenticated user fetched successfully');
    expect(response.body.data).toEqual(mockUserData);
    expect(meService.getAuthenticatedUser).toHaveBeenCalledWith('user123');
  });

  it('should fail with 401 UNAUTHORIZED if req.user is missing', async () => {
    const response = await request(app).get('/api/v1/auth/me');

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(response.body.success).toBe(false);
  });
});
