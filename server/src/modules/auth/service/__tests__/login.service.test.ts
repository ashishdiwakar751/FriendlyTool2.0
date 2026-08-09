import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginService } from '../login.service.js';

describe('LoginService', () => {
  let service: LoginService;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      findByEmailWithPassword: vi.fn(),
      updateUser: vi.fn(),
    };
    service = new LoginService(mockRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw if user not found', async () => {
    mockRepository.findByEmailWithPassword.mockResolvedValue(null);
    await expect(service.loginUser({ email: 'test@test.com', password: 'password' }))
      .rejects.toThrow('Invalid email or password');
  });
});
