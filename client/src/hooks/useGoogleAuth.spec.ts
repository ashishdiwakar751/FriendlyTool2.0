import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGoogleAuth } from './useGoogleAuth.js';
import * as oauthUtils from '../utils/oauth.js';

describe('useGoogleAuth', () => {
  const mockService = {
    initiateGoogleLogin: vi.fn(),
    fetchCurrentUser: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('window', {
      location: {
        search: '',
      },
    });
    vi.spyOn(oauthUtils, 'extractOAuthErrorFromUrl').mockReturnValue(null);
    vi.spyOn(oauthUtils, 'cleanOAuthQueryParams').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useGoogleAuth(mockService as any));
    
    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should call loginWithGoogle successfully', async () => {
    mockService.initiateGoogleLogin.mockResolvedValueOnce('http://mock-auth-url');
    const { result } = renderHook(() => useGoogleAuth(mockService as any));

    let authUrl;
    await act(async () => {
      authUrl = await result.current.loginWithGoogle();
    });

    expect(mockService.initiateGoogleLogin).toHaveBeenCalledWith(true);
    expect(authUrl).toBe('http://mock-auth-url');
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should handle loginWithGoogle error', async () => {
    mockService.initiateGoogleLogin.mockRejectedValueOnce(new Error('Login failed'));
    const { result } = renderHook(() => useGoogleAuth(mockService as any));

    let authUrl;
    await act(async () => {
      authUrl = await result.current.loginWithGoogle();
    });

    expect(authUrl).toBeUndefined();
    expect(result.current.error).toBe('Login failed');
    expect(result.current.loading).toBe(false);
  });

  it('should fetch user session successfully', async () => {
    const mockUser = { id: '1', email: 'test@google.com' };
    mockService.fetchCurrentUser.mockResolvedValueOnce(mockUser);
    const { result } = renderHook(() => useGoogleAuth(mockService as any));

    let fetchedUser;
    await act(async () => {
      fetchedUser = await result.current.fetchUserSession();
    });

    expect(mockService.fetchCurrentUser).toHaveBeenCalled();
    expect(fetchedUser).toEqual(mockUser);
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should handle fetch user session error', async () => {
    mockService.fetchCurrentUser.mockRejectedValueOnce(new Error('Fetch failed'));
    const { result } = renderHook(() => useGoogleAuth(mockService as any));

    let fetchedUser;
    await act(async () => {
      fetchedUser = await result.current.fetchUserSession();
    });

    expect(fetchedUser).toBeNull();
    expect(result.current.error).toBe('Fetch failed');
    expect(result.current.loading).toBe(false);
  });

  it('should clear error', () => {
    const { result } = renderHook(() => useGoogleAuth(mockService as any));
    
    act(() => {
      // Intentionally set an error via internal state simulation or mock fetch error
    });
    
    // Better way to test clearError: mock an error first
    mockService.initiateGoogleLogin.mockRejectedValueOnce(new Error('Mock err'));
    act(() => {
      result.current.loginWithGoogle();
    });
    
    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });

  it('should extract oauth error from url on mount', () => {
    vi.stubGlobal('window', {
      location: {
        search: '?error=access_denied',
      },
    });
    vi.spyOn(oauthUtils, 'extractOAuthErrorFromUrl').mockReturnValue('access_denied');

    const { result } = renderHook(() => useGoogleAuth(mockService as any));

    expect(oauthUtils.extractOAuthErrorFromUrl).toHaveBeenCalled();
    expect(result.current.error).toBe('access_denied');
    expect(oauthUtils.cleanOAuthQueryParams).toHaveBeenCalled();
  });
});
