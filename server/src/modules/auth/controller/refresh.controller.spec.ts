import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import cookieParser from 'cookie-parser';
import { refreshController } from './refresh.controller.js';
import { refreshRepository } from '../repository/refresh.repository.js';
import { JwtUtil } from '../utils/jwt.util.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';

// Mock dependencies
vi.mock('../repository/refresh.repository.js', () => ({
  refreshRepository: {
    findById: vi.fn(),
  }
}));

vi.mock('../utils/jwt.util.js', () => ({
  JwtUtil: {
    verifyRefreshToken: vi.fn(),
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
  }
}));

describe('RefreshController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.post('/api/v1/auth/refresh', refreshController.refreshToken);
    app.use(errorHandler);
  });

  const mockUser = {
    _id: 'user123',
    name: 'Test User',
    email: 'test@example.com',
    role: 'user',
    status: 'active',
    isVerified: true,
    isPremium: false,
    loginProvider: 'local',
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should successfully refresh tokens', async () => {
    vi.mocked(JwtUtil.verifyRefreshToken).mockReturnValue({ userId: 'user123' } as any);
    vi.mocked(refreshRepository.findById).mockResolvedValue(mockUser as any);
    vi.mocked(JwtUtil.generateAccessToken).mockReturnValue('new_access_token');
    vi.mocked(JwtUtil.generateRefreshToken).mockReturnValue('new_refresh_token');

    const response = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`${AUTH_CONSTANTS.COOKIES.REFRESH_TOKEN_NAME}=valid_token`])
      .send();

    expect(response.status).toBe(HTTP_STATUS.OK);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Token refreshed successfully');
    expect(response.body.data.email).toBe('test@example.com');
    
    // Check if cookies are set
    const cookies = response.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((c: string) => c.includes('accessToken=new_access_token'))).toBeTruthy();
    expect(cookies.some((c: string) => c.includes('refreshToken=new_refresh_token'))).toBeTruthy();
  });

  it('should fail if refresh token cookie is missing', async () => {
    const response = await request(app)
      .post('/api/v1/auth/refresh')
      .send();

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(response.body.success).toBe(false);
  });

  it('should fail if user is not found', async () => {
    vi.mocked(JwtUtil.verifyRefreshToken).mockReturnValue({ userId: 'user123' } as any);
    vi.mocked(refreshRepository.findById).mockResolvedValue(null);

    const response = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`${AUTH_CONSTANTS.COOKIES.REFRESH_TOKEN_NAME}=valid_token`])
      .send();

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(response.body.success).toBe(false);
  });
});
