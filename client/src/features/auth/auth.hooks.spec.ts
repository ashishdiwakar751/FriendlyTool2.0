import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import React from 'react';

import authReducer, { logoutState, setCredentials, setError } from './auth.slice.js';
import {
  useAuth,
  useRoleAccess,
  useAutoLogin,
  loginFormSchema,
  registerFormSchema,
  forgotPasswordFormSchema,
  resetPasswordFormSchema,
  verifyEmailFormSchema,
  strongPasswordSchema,
  useLoginForm,
  useRegisterForm,
  useForgotPasswordForm,
  useResetPasswordForm,
  useVerifyEmailForm
} from './auth.hooks.js';
import { authService } from './auth.service.js';
import { appFoundationService } from '../../services/app.service.js';

vi.mock('./auth.service.js', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    checkAccess: vi.fn(),
    initiateGoogleLogin: vi.fn(),
    autoLogin: vi.fn(),
    getStoredToken: vi.fn(),
  }
}));

vi.mock('../../services/app.service.js', () => ({
  appFoundationService: {
    checkRole: vi.fn()
  }
}));

describe('Auth Hooks', () => {
  let store: any;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  describe('useAuth', () => {
    it('should provide auth state and methods', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.login).toBeInstanceOf(Function);
      expect(result.current.register).toBeInstanceOf(Function);
      expect(result.current.logout).toBeInstanceOf(Function);
      expect(result.current.googleLogin).toBeInstanceOf(Function);
      expect(result.current.checkAccess).toBeInstanceOf(Function);
      expect(result.current.clearError).toBeInstanceOf(Function);
    });

    it('login should call authService.login', async () => {
      const mockUser = { id: '1', name: 'Test' };
      vi.mocked(authService.login).mockResolvedValueOnce({ user: mockUser as any, accessToken: 'token' });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.login({ email: 'test@test.com', password: 'Password1!', rememberMe: true });
      });

      expect(authService.login).toHaveBeenCalledWith({ email: 'test@test.com', password: 'Password1!', rememberMe: true });
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.rememberMe).toBe(true);
    });

    it('login should handle errors', async () => {
      vi.mocked(authService.login).mockRejectedValueOnce(new Error('Login error'));
      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        try {
          await result.current.login({ email: 'test@test.com', password: 'pwd' });
        } catch (e) {}
      });

      expect(result.current.error).toBe('Login error');
      expect(result.current.isLoading).toBe(false);
    });

    it('register should call authService.register', async () => {
      const mockUser = { id: '2', name: 'Test 2' };
      vi.mocked(authService.register).mockResolvedValueOnce({ user: mockUser as any, accessToken: 'token2' });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.register({ name: 'Test', email: 'test@test.com', password: 'Password1!' });
      });

      expect(authService.register).toHaveBeenCalled();
      expect(result.current.user).toEqual(mockUser);
    });

    it('register should handle errors', async () => {
      vi.mocked(authService.register).mockRejectedValueOnce(new Error('Reg error'));
      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        try {
          await result.current.register({ name: 't', email: 'e', password: 'p' });
        } catch (e) {}
      });

      expect(result.current.error).toBe('Reg error');
    });

    it('logout should call authService.logout and clear state', async () => {
      store.dispatch(setCredentials({ user: { id: '1' } as any, accessToken: 'tok' }));
      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.logout();
      });

      expect(authService.logout).toHaveBeenCalled();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
    });

    it('googleLogin should call authService.initiateGoogleLogin', async () => {
      vi.mocked(authService.initiateGoogleLogin).mockResolvedValueOnce('http://google.com/auth');
      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.googleLogin();
      });

      expect(authService.initiateGoogleLogin).toHaveBeenCalled();
    });

    it('googleLogin should handle errors', async () => {
      vi.mocked(authService.initiateGoogleLogin).mockRejectedValueOnce(new Error('Google err'));
      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        try {
          await result.current.googleLogin();
        } catch (e) {}
      });

      expect(result.current.error).toBe('Google err');
    });

    it('checkAccess should delegate to authService', () => {
      vi.mocked(authService.checkAccess).mockReturnValue(true);
      const { result } = renderHook(() => useAuth(), { wrapper });

      expect(result.current.checkAccess('admin')).toBe(true);
      expect(authService.checkAccess).toHaveBeenCalledWith('admin', undefined);
    });

    it('clearError should clear error in state', () => {
      store.dispatch(setError('Some error'));
      const { result } = renderHook(() => useAuth(), { wrapper });

      expect(result.current.error).toBe('Some error');
      
      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('Schemas', () => {
    it('strongPasswordSchema validates correctly', () => {
      expect(strongPasswordSchema.safeParse('weak').success).toBe(false);
      expect(strongPasswordSchema.safeParse('StrongPass1!').success).toBe(true);
    });

    it('loginFormSchema validates correctly', () => {
      expect(loginFormSchema.safeParse({ email: 'invalid', password: '' }).success).toBe(false);
      expect(loginFormSchema.safeParse({ email: 'test@test.com', password: 'Password1!' }).success).toBe(true);
    });

    it('registerFormSchema validates correctly', () => {
      expect(registerFormSchema.safeParse({ name: 'A', email: 'test', password: 'pwd', confirmPassword: 'pwd2' }).success).toBe(false);
      expect(registerFormSchema.safeParse({ 
        name: 'Test', email: 'test@test.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' 
      }).success).toBe(true);
      // mismatch password
      expect(registerFormSchema.safeParse({ 
        name: 'Test', email: 'test@test.com', password: 'StrongPassword1!', confirmPassword: 'StrongPassword1!2' 
      }).success).toBe(false);
    });

    it('forgotPasswordFormSchema validates correctly', () => {
      expect(forgotPasswordFormSchema.safeParse({ email: 'bad' }).success).toBe(false);
      expect(forgotPasswordFormSchema.safeParse({ email: 'test@test.com' }).success).toBe(true);
    });

    it('resetPasswordFormSchema validates correctly', () => {
      expect(resetPasswordFormSchema.safeParse({ token: '', newPassword: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' }).success).toBe(false);
      expect(resetPasswordFormSchema.safeParse({ token: 'tok', newPassword: 'StrongPassword1!', confirmPassword: 'StrongPassword1!' }).success).toBe(true);
    });

    it('verifyEmailFormSchema validates correctly', () => {
      expect(verifyEmailFormSchema.safeParse({ token: '' }).success).toBe(false);
      expect(verifyEmailFormSchema.safeParse({ token: '123' }).success).toBe(true);
    });
  });

  describe('Form Hooks', () => {
    it('useLoginForm returns default values', () => {
      const { result } = renderHook(() => useLoginForm());
      expect(result.current.control._defaultValues.email).toBe('');
    });
    
    it('useRegisterForm returns default values', () => {
      const { result } = renderHook(() => useRegisterForm());
      expect(result.current.control._defaultValues.name).toBe('');
    });

    it('useForgotPasswordForm returns default values', () => {
      const { result } = renderHook(() => useForgotPasswordForm());
      expect(result.current.control._defaultValues.email).toBe('');
    });

    it('useResetPasswordForm returns default token', () => {
      const { result } = renderHook(() => useResetPasswordForm('abc'));
      expect(result.current.control._defaultValues.token).toBe('abc');
    });

    it('useVerifyEmailForm returns default token', () => {
      const { result } = renderHook(() => useVerifyEmailForm('def'));
      expect(result.current.control._defaultValues.token).toBe('def');
    });
  });

  describe('useAutoLogin', () => {
    it('should set initializing, call autoLogin, set credentials and clear initializing', async () => {
      const mockUser = { id: '3' };
      vi.mocked(authService.autoLogin).mockResolvedValueOnce(mockUser as any);
      vi.mocked(authService.getStoredToken).mockReturnValueOnce('stored-token');

      const { result } = renderHook(() => useAutoLogin(), { wrapper });

      // Need to await for promises to flush
      await act(async () => {
        await new Promise(r => setTimeout(r, 0));
      });

      expect(authService.autoLogin).toHaveBeenCalled();
      const state = store.getState().auth;
      expect(state.user).toEqual(mockUser);
      expect(state.accessToken).toBe('stored-token');
      expect(state.isInitializing).toBe(false);
    });

    it('should handle autoLogin failure and logout state', async () => {
      vi.mocked(authService.autoLogin).mockRejectedValueOnce(new Error('fail'));

      renderHook(() => useAutoLogin(), { wrapper });

      await act(async () => {
        await new Promise(r => setTimeout(r, 0));
      });

      const state = store.getState().auth;
      expect(state.user).toBeNull();
      expect(state.isInitializing).toBe(false);
    });
  });

  describe('useRoleAccess', () => {
    it('should return false if user is not logged in', () => {
      const { result } = renderHook(() => useRoleAccess('admin'), { wrapper });
      expect(result.current).toBe(false);
    });

    it('should check role if user is logged in', () => {
      store.dispatch(setCredentials({ user: { id: '1', role: 'user' } as any }));
      vi.mocked(appFoundationService.checkRole).mockReturnValueOnce(true);

      const { result } = renderHook(() => useRoleAccess('user'), { wrapper });
      
      expect(appFoundationService.checkRole).toHaveBeenCalledWith('user', 'user');
      expect(result.current).toBe(true);
    });
  });
});
