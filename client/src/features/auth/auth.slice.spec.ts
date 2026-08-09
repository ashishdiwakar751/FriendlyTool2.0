import { describe, it, expect } from 'vitest';
import authReducer, {
  setCredentials,
  setAccessToken,
  setLoading,
  setError,
  setInitializing,
  setRememberMe,
  logoutState,
  selectCurrentUser,
  selectIsAuthenticated,
  selectAuthLoading,
  selectAuthInitializing,
  selectAuthError,
  selectUserRole,
  selectAccessToken,
  selectRememberMe,
} from './auth.slice.js';

describe('Auth Slice', () => {
  const initialState = {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: false,
    isInitializing: true,
    error: null,
    rememberMe: false,
  };

  it('should return initial state', () => {
    expect(authReducer(undefined, { type: 'unknown' })).toEqual(initialState);
  });

  it('should handle setCredentials', () => {
    const user = { id: '1', name: 'Test User', email: 'test@test.com', role: 'user' as const };
    const actual = authReducer(
      initialState,
      setCredentials({ user, accessToken: 'token', rememberMe: true })
    );
    expect(actual.user).toEqual(user);
    expect(actual.accessToken).toBe('token');
    expect(actual.rememberMe).toBe(true);
    expect(actual.isAuthenticated).toBe(true);
    expect(actual.isLoading).toBe(false);
    expect(actual.isInitializing).toBe(false);
    expect(actual.error).toBeNull();
  });

  it('should handle setCredentials without optional fields', () => {
    const user = { id: '1', name: 'Test User', email: 'test@test.com', role: 'user' as const };
    const stateWithToken = { ...initialState, accessToken: 'oldToken', rememberMe: false };
    const actual = authReducer(stateWithToken, setCredentials({ user }));
    expect(actual.accessToken).toBe('oldToken'); // Remains unchanged if not provided
    expect(actual.rememberMe).toBe(false);
    expect(actual.isAuthenticated).toBe(true);
  });

  it('should handle setAccessToken', () => {
    const stateWithUser = { ...initialState, user: { id: '1', role: 'user' } as any };
    const actual = authReducer(stateWithUser, setAccessToken('newToken'));
    expect(actual.accessToken).toBe('newToken');
    expect(actual.isAuthenticated).toBe(true);
  });

  it('should handle setAccessToken with null', () => {
    const actual = authReducer(initialState, setAccessToken(null));
    expect(actual.accessToken).toBeNull();
  });

  it('should handle setLoading', () => {
    const actual = authReducer(initialState, setLoading(true));
    expect(actual.isLoading).toBe(true);
  });

  it('should handle setError', () => {
    const state = { ...initialState, isLoading: true };
    const actual = authReducer(state, setError('Error!'));
    expect(actual.error).toBe('Error!');
    expect(actual.isLoading).toBe(false);
  });

  it('should handle setInitializing', () => {
    const actual = authReducer(initialState, setInitializing(false));
    expect(actual.isInitializing).toBe(false);
  });

  it('should handle setRememberMe', () => {
    const actual = authReducer(initialState, setRememberMe(true));
    expect(actual.rememberMe).toBe(true);
  });

  it('should handle logoutState', () => {
    const state = {
      user: { id: '1' } as any,
      accessToken: 'token',
      isAuthenticated: true,
      isLoading: true,
      isInitializing: true,
      error: 'error',
      rememberMe: true,
    };
    const actual = authReducer(state, logoutState());
    expect(actual).toEqual({
      ...initialState,
      isInitializing: false,
      rememberMe: true,
    });
  });

  describe('Selectors', () => {
    const mockState = {
      auth: {
        user: { id: '1', role: 'admin' as const, name: 'Admin', email: 'admin@admin.com' },
        accessToken: 'mock-token',
        isAuthenticated: true,
        isLoading: false,
        isInitializing: false,
        error: 'mock-error',
        rememberMe: true,
      },
    };

    it('selectCurrentUser', () => {
      expect(selectCurrentUser(mockState)).toEqual(mockState.auth.user);
    });

    it('selectIsAuthenticated', () => {
      expect(selectIsAuthenticated(mockState)).toBe(true);
    });

    it('selectAuthLoading', () => {
      expect(selectAuthLoading(mockState)).toBe(false);
    });

    it('selectAuthInitializing', () => {
      expect(selectAuthInitializing(mockState)).toBe(false);
    });

    it('selectAuthError', () => {
      expect(selectAuthError(mockState)).toBe('mock-error');
    });

    it('selectUserRole', () => {
      expect(selectUserRole(mockState)).toBe('admin');
      
      const guestState = { auth: { ...mockState.auth, user: null } };
      expect(selectUserRole(guestState)).toBe('guest');
    });

    it('selectAccessToken', () => {
      expect(selectAccessToken(mockState)).toBe('mock-token');
    });

    it('selectRememberMe', () => {
      expect(selectRememberMe(mockState)).toBe(true);
    });
  });
});
