import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { loginController } from './login.controller.js';
import { loginRepository } from '../repository/login.repository.js';
import { PasswordUtil } from '../utils/password.util.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';

// Mock dependencies
vi.mock('../repository/login.repository.js', () => ({
  loginRepository: {
    findByEmailWithPassword: vi.fn(),
    updateUser: vi.fn(),
  }
}));

vi.mock('../utils/password.util.js', () => ({
  PasswordUtil: {
    compare: vi.fn(),
  }
}));

describe('LoginController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    app.post('/api/v1/auth/login', loginController.login);
    app.use(errorHandler);
  });

  const mockUser = {
    _id: 'user123',
    name: 'Test User',
    email: 'test@example.com',
    password: 'hashedPassword',
    role: 'user',
    status: 'active',
    isVerified: true,
    isPremium: false,
    loginProvider: 'local',
    failedLoginAttempts: 0,
    accountLockedUntil: null,
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should successfully login and return tokens in cookies', async () => {
    vi.mocked(loginRepository.findByEmailWithPassword).mockResolvedValue(mockUser as any);
    vi.mocked(PasswordUtil.compare).mockResolvedValue(true);
    vi.mocked(loginRepository.updateUser).mockResolvedValue(mockUser as any);

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(response.status).toBe(HTTP_STATUS.OK);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('User logged in successfully');
    expect(response.body.data.user.email).toBe('test@example.com');
    expect(response.body.data.accessToken).toBeDefined();
    
    // Check if cookies are set
    const cookies = response.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((cookie: string) => cookie.includes('accessToken='))).toBeTruthy();
    expect(cookies.some((cookie: string) => cookie.includes('refreshToken='))).toBeTruthy();
  });

  it('should fail if user does not exist', async () => {
    vi.mocked(loginRepository.findByEmailWithPassword).mockResolvedValue(null);

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nonexistent@example.com', password: 'password123' });

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(response.body.success).toBe(false);
  });

  it('should fail with invalid password', async () => {
    vi.mocked(loginRepository.findByEmailWithPassword).mockResolvedValue(mockUser as any);
    vi.mocked(PasswordUtil.compare).mockResolvedValue(false);
    vi.mocked(loginRepository.updateUser).mockResolvedValue(mockUser as any);

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(response.body.success).toBe(false);
  });

  it('should fail if account is locked', async () => {
    const lockedUser = {
      ...mockUser,
      accountLockedUntil: new Date(Date.now() + 10 * 60 * 1000), // Locked for 10 mins
    };
    
    vi.mocked(loginRepository.findByEmailWithPassword).mockResolvedValue(lockedUser as any);

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Account is locked');
  });

  it('should fail if account is soft-deleted', async () => {
    const deletedUser = { ...mockUser, isDeleted: true };
    vi.mocked(loginRepository.findByEmailWithPassword).mockResolvedValue(deletedUser as any);

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    expect(response.body.success).toBe(false);
  });
});
