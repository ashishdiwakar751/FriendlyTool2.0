import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authService } from './auth.service.js';
import { appFoundationService } from '../../services/app.service.js';
import { googleAuthService } from '../../services/googleAuth.service.js';

vi.mock('../../services/app.service.js', () => ({
  appFoundationService: {
    request: vi.fn(),
    showToast: vi.fn(),
    storage: vi.fn(),
    checkRole: vi.fn(),
    checkPermission: vi.fn(),
  }
}));

vi.mock('../../services/googleAuth.service.js', () => ({
  googleAuthService: {
    initiateGoogleLogin: vi.fn(),
    fetchCurrentUser: vi.fn(),
  }
}));

describe('Auth Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('login calls appFoundationService.request and stores tokens', async () => {
    const mockResponse = {
      success: true,
      data: {
        user: { id: '1', name: 'Test' },
        accessToken: 'token123'
      }
    };
    (appFoundationService.request as any).mockResolvedValue(mockResponse);

    const result = await authService.login({ email: 'test@test.com', password: 'Password1!' });

    expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({
      url: '/api/v1/auth/login',
      method: 'POST',
      data: { email: 'test@test.com', password: 'Password1!' }
    }));
    expect(result).toEqual(mockResponse.data);
    expect(appFoundationService.storage).toHaveBeenCalledWith('ft_access_token', 'token123', 'local');
    expect(appFoundationService.storage).toHaveBeenCalledWith('ft_auth_user', mockResponse.data.user, 'local');
  });

  it('logout calls request and clears session', async () => {
    (appFoundationService.request as any).mockResolvedValue({ success: true });
    
    await authService.logout();
    
    expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({
      url: '/api/v1/auth/logout',
      method: 'POST'
    }));
    expect(appFoundationService.storage).toHaveBeenCalledWith('ft_access_token', null, 'local');
    expect(appFoundationService.storage).toHaveBeenCalledWith('ft_auth_user', null, 'local');
  });

  it('autoLogin attempts to fetch user and refresh token', async () => {
    (googleAuthService.fetchCurrentUser as any).mockResolvedValueOnce(null);
    (appFoundationService.request as any).mockResolvedValueOnce({
      success: true,
      data: { accessToken: 'newToken' }
    });
    const mockUser = { id: '1', name: 'Test' };
    (googleAuthService.fetchCurrentUser as any).mockResolvedValueOnce(mockUser);

    const result = await authService.autoLogin();
    
    expect(result).toEqual(mockUser);
    expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({
      url: '/api/v1/auth/refresh'
    }));
  });
});
