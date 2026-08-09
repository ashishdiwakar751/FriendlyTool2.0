import type { UserRole, Permission, ApiResponse } from '../../types/app.types.js';
import type {
  AuthUser,
  AuthResponseData,
  LoginCredentials,
  RegisterCredentials,
  ForgotPasswordCredentials,
  ResetPasswordCredentials,
  VerifyEmailCredentials,
  AuthState,
  GoogleAuthResponse,
} from './auth.types.js';

export interface PasswordValidationRules {
  minLength: number;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export interface IAuthService {
  login(credentials: LoginCredentials): Promise<AuthResponseData>;
  register(credentials: RegisterCredentials): Promise<AuthResponseData>;
  forgotPassword(credentials: ForgotPasswordCredentials): Promise<{ message: string }>;
  resetPassword(credentials: ResetPasswordCredentials): Promise<{ message: string }>;
  verifyEmail(credentials: VerifyEmailCredentials): Promise<{ message: string }>;
  logout(): Promise<void>;
  refreshToken(): Promise<string | null>;
  initiateGoogleLogin(): Promise<string>;
  fetchCurrentUser(): Promise<AuthUser | null>;
  autoLogin(): Promise<AuthUser | null>;
  checkAccess(requiredRole?: UserRole | UserRole[], requiredPermission?: Permission | Permission[]): boolean;
  getStoredToken(): string | null;
  setStoredToken(token: string | null, rememberMe?: boolean): void;
  clearSession(): void;
}

export interface IAuthRepository {
  login(credentials: LoginCredentials): Promise<ApiResponse<AuthResponseData>>;
  register(credentials: RegisterCredentials): Promise<ApiResponse<AuthResponseData>>;
  forgotPassword(credentials: ForgotPasswordCredentials): Promise<ApiResponse<{ message: string }>>;
  resetPassword(credentials: ResetPasswordCredentials): Promise<ApiResponse<{ message: string }>>;
  verifyEmail(credentials: VerifyEmailCredentials): Promise<ApiResponse<{ message: string }>>;
  refreshToken(): Promise<ApiResponse<{ accessToken: string }>>;
  logout(): Promise<ApiResponse<{ message: string }>>;
  getCurrentUser(): Promise<ApiResponse<AuthUser>>;
}
