import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { registerController } from './register.controller.js';
import { registerRepository } from '../repository/register.repository.js';
import { PasswordUtil } from '../utils/password.util.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';

// Mock dependencies
vi.mock('../repository/register.repository.js', () => ({
  registerRepository: {
    findByEmail: vi.fn(),
    createUser: vi.fn(),
  }
}));

vi.mock('../utils/password.util.js', () => ({
  PasswordUtil: {
    hash: vi.fn(),
  }
}));

describe('RegisterController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    app.post('/api/v1/auth/register', registerController.register);
    app.use(errorHandler);
  });

  const mockSavedUser = {
    _id: 'user123',
    name: 'Test User',
    email: 'test@example.com',
    password: 'hashedPassword123',
    role: 'user',
    status: 'active',
    isVerified: false,
    isPremium: false,
    loginProvider: 'local',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should successfully register a new user', async () => {
    vi.mocked(registerRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(PasswordUtil.hash).mockResolvedValue('hashedPassword123');
    vi.mocked(registerRepository.createUser).mockResolvedValue(mockSavedUser as any);

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

    expect(response.status).toBe(HTTP_STATUS.CREATED);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('User registered successfully');
    expect(response.body.data.user.email).toBe('test@example.com');
    expect(response.body.data.user.id).toBe('user123');
    expect(response.body.data.accessToken).toBeDefined();
  });

  it('should fail if email is already registered', async () => {
    vi.mocked(registerRepository.findByEmail).mockResolvedValue(mockSavedUser as any);

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

    expect(response.status).toBe(HTTP_STATUS.CONFLICT);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('User with this email address already exists');
  });
});
