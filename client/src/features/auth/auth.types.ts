import type { UserRole, Permission, ApiResponse } from '../../types/app.types.js';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole | string;
  status?: string;
  isVerified: boolean;
  isPremium?: boolean;
  loginProvider?: string;
  profileImage?: string;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface ForgotPasswordCredentials {
  email: string;
}

export interface ResetPasswordCredentials {
  token: string;
  newPassword: string;
  confirmPassword?: string;
}

export interface VerifyEmailCredentials {
  token: string;
}

export interface AuthResponseData {
  user: AuthUser;
  accessToken?: string;
  refreshToken?: string;
  message?: string;
}

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  error: string | null;
  rememberMe: boolean;
}

export interface GoogleAuthResponse {
  url?: string;
  user?: AuthUser;
  accessToken?: string;
}

export type AuthApiResponse<T = AuthResponseData> = ApiResponse<T>;
