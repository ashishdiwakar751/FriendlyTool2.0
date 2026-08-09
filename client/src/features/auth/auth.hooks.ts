import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { appFoundationService } from '../../services/app.service.js';
import type { UserRole, Permission } from '../../types/app.types.js';
import { authService } from './auth.service.js';
import {
  setCredentials,
  setLoading,
  setError,
  setInitializing,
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
import type {
  AuthUser,
  LoginCredentials,
  RegisterCredentials,
  ForgotPasswordCredentials,
  ResetPasswordCredentials,
  VerifyEmailCredentials,
  AuthState,
} from './auth.types.js';

// ==========================================
// ZOD VALIDATION SCHEMAS
// ==========================================

export const strongPasswordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(100, 'Password must not exceed 100 characters')
  .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Must contain at least one number')
  .regex(/[^a-zA-Z0-9]/, 'Must contain at least one special character');

export const loginFormSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .max(255, 'Email must not exceed 255 characters'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required')
    .max(100, 'Password must not exceed 100 characters'),
  rememberMe: z.boolean().optional(),
});

export const registerFormSchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must not exceed 100 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address')
      .max(255, 'Email must not exceed 255 characters'),
    password: strongPasswordSchema,
    confirmPassword: z.string({ required_error: 'Confirm password is required' }).min(1, 'Confirm password is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordFormSchema = z.object({
  email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address'),
});

export const resetPasswordFormSchema = z
  .object({
    token: z.string({ required_error: 'Token is required' }).min(1, 'Token is required'),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string({ required_error: 'Confirm password is required' }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verifyEmailFormSchema = z.object({
  token: z.string({ required_error: 'Verification token is required' }).min(1, 'Token is required'),
});

// ==========================================
// CUSTOM HOOKS
// ==========================================

export function useAuth() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isLoading = useSelector(selectAuthLoading);
  const isInitializing = useSelector(selectAuthInitializing);
  const error = useSelector(selectAuthError);
  const role = useSelector(selectUserRole);
  const accessToken = useSelector(selectAccessToken);
  const rememberMe = useSelector(selectRememberMe);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const data = await authService.login(credentials);
        dispatch(
          setCredentials({
            user: data.user,
            accessToken: data.accessToken,
            rememberMe: credentials.rememberMe,
          })
        );
        return data;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Login failed';
        dispatch(setError(msg));
        throw err;
      } finally {
        dispatch(setLoading(false));
      }
    },
    [dispatch]
  );

  const register = useCallback(
    async (credentials: RegisterCredentials) => {
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const data = await authService.register(credentials);
        dispatch(
          setCredentials({
            user: data.user,
            accessToken: data.accessToken,
          })
        );
        return data;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Registration failed';
        dispatch(setError(msg));
        throw err;
      } finally {
        dispatch(setLoading(false));
      }
    },
    [dispatch]
  );

  const logout = useCallback(async () => {
    dispatch(setLoading(true));
    try {
      await authService.logout();
    } finally {
      dispatch(logoutState());
    }
  }, [dispatch]);

  const googleLogin = useCallback(async () => {
    dispatch(setLoading(true));
    try {
      await authService.initiateGoogleLogin();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google authentication failed';
      dispatch(setError(msg));
      dispatch(setLoading(false));
      throw err;
    }
  }, [dispatch]);

  const checkAccess = useCallback(
    (requiredRole?: UserRole | UserRole[], requiredPermission?: Permission | Permission[]) => {
      return authService.checkAccess(requiredRole, requiredPermission);
    },
    []
  );

  const clearError = useCallback(() => {
    dispatch(setError(null));
  }, [dispatch]);

  return {
    user,
    isAuthenticated,
    isLoading,
    isInitializing,
    error,
    role,
    accessToken,
    rememberMe,
    login,
    register,
    logout,
    googleLogin,
    checkAccess,
    clearError,
  };
}

export function useLoginForm(): UseFormReturn<z.infer<typeof loginFormSchema>> {
  return useForm<z.infer<typeof loginFormSchema>>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    mode: 'onTouched',
  });
}

export function useRegisterForm(): UseFormReturn<z.infer<typeof registerFormSchema>> {
  return useForm<z.infer<typeof registerFormSchema>>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onTouched',
  });
}

export function useForgotPasswordForm(): UseFormReturn<z.infer<typeof forgotPasswordFormSchema>> {
  return useForm<z.infer<typeof forgotPasswordFormSchema>>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: {
      email: '',
    },
    mode: 'onTouched',
  });
}

export function useResetPasswordForm(defaultToken = ''): UseFormReturn<z.infer<typeof resetPasswordFormSchema>> {
  return useForm<z.infer<typeof resetPasswordFormSchema>>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: {
      token: defaultToken,
      newPassword: '',
      confirmPassword: '',
    },
    mode: 'onTouched',
  });
}

export function useVerifyEmailForm(defaultToken = ''): UseFormReturn<z.infer<typeof verifyEmailFormSchema>> {
  return useForm<z.infer<typeof verifyEmailFormSchema>>({
    resolver: zodResolver(verifyEmailFormSchema),
    defaultValues: {
      token: defaultToken,
    },
    mode: 'onTouched',
  });
}

export function useAutoLogin() {
  const dispatch = useDispatch();

  useEffect(() => {
    let isMounted = true;
    const initSession = async () => {
      dispatch(setInitializing(true));
      try {
        const user = await authService.autoLogin();
        if (user && isMounted) {
          const token = authService.getStoredToken() || undefined;
          dispatch(setCredentials({ user, accessToken: token }));
        } else if (isMounted) {
          dispatch(logoutState());
        }
      } catch {
        if (isMounted) {
          dispatch(logoutState());
        }
      } finally {
        if (isMounted) {
          dispatch(setInitializing(false));
        }
      }
    };

    initSession();
    return () => {
      isMounted = false;
    };
  }, [dispatch]);
}

export function useRoleAccess(requiredRole?: UserRole | UserRole[]) {
  const user = useSelector(selectCurrentUser);
  if (!user) return false;
  return appFoundationService.checkRole(user.role as UserRole, requiredRole || 'user');
}
