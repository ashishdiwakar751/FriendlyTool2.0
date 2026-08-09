import { appFoundationService } from '../../services/app.service.js';
import { googleAuthService } from '../../services/googleAuth.service.js';
import type { UserRole, Permission, ApiResponse } from '../../types/app.types.js';
import type { IAuthService } from './auth.interface.js';
import type {
  AuthUser,
  AuthResponseData,
  LoginCredentials,
  RegisterCredentials,
  ForgotPasswordCredentials,
  ResetPasswordCredentials,
  VerifyEmailCredentials,
} from './auth.types.js';

const STORAGE_KEYS = {
  TOKEN: 'ft_access_token',
  USER: 'ft_auth_user',
  REMEMBER: 'ft_remember_me',
} as const;

export class AuthService implements IAuthService {
  private static instance: AuthService;

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Authenticates user with email & password.
   */
  public async login(credentials: LoginCredentials): Promise<AuthResponseData> {
    const response = await appFoundationService.request<AuthResponseData>({
      url: '/auth/login',
      method: 'POST',
      data: {
        email: credentials.email,
        password: credentials.password,
      },
      withCredentials: true,
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Login failed');
    }

    const user = response.data.user || (response.data as unknown as AuthUser);
    const accessToken = response.data.accessToken;
    if (accessToken) {
      this.setStoredToken(accessToken, credentials.rememberMe);
    }
    this.setStoredUser(user, credentials.rememberMe);

    appFoundationService.showToast('success', `Welcome back, ${user?.name || 'User'}!`);
    return { user, accessToken };
  }

  /**
   * Registers a new user account.
   */
  public async register(credentials: RegisterCredentials): Promise<AuthResponseData> {
    const response = await appFoundationService.request<AuthResponseData>({
      url: '/auth/register',
      method: 'POST',
      data: {
        name: credentials.name,
        email: credentials.email,
        password: credentials.password,
      },
      withCredentials: true,
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Registration failed');
    }

    const { user, accessToken } = response.data;
    if (accessToken) {
      this.setStoredToken(accessToken);
    }
    this.setStoredUser(user);

    appFoundationService.showToast('success', 'Account created successfully!');
    return response.data;
  }

  /**
   * Sends password reset email link.
   */
  public async forgotPassword(credentials: ForgotPasswordCredentials): Promise<{ message: string }> {
    const response = await appFoundationService.request<{ message: string }>({
      url: '/auth/forgot-password',
      method: 'POST',
      data: { email: credentials.email },
    });

    if (!response.success) {
      throw new Error(response.message || 'Forgot password request failed');
    }

    appFoundationService.showToast('info', response.message || 'Password reset link sent to your email.');
    return { message: response.message || 'Reset link sent successfully' };
  }

  /**
   * Resets password using valid token.
   */
  public async resetPassword(credentials: ResetPasswordCredentials): Promise<{ message: string }> {
    const response = await appFoundationService.request<{ message: string }>({
      url: '/auth/reset-password',
      method: 'POST',
      data: {
        token: credentials.token,
        newPassword: credentials.newPassword,
        confirmPassword: credentials.confirmPassword || credentials.newPassword,
      },
    });

    if (!response.success) {
      throw new Error(response.message || 'Password reset failed');
    }

    appFoundationService.showToast('success', 'Password reset successfully. You can now log in.');
    return { message: response.message || 'Password reset successful' };
  }

  /**
   * Verifies user email address.
   */
  public async verifyEmail(credentials: VerifyEmailCredentials): Promise<{ message: string }> {
    const response = await appFoundationService.request<{ message: string }>({
      url: '/auth/verify-email',
      method: 'POST',
      data: { token: credentials.token },
    });

    if (!response.success) {
      throw new Error(response.message || 'Email verification failed');
    }

    appFoundationService.showToast('success', 'Email verified successfully!');
    return { message: response.message || 'Email verified' };
  }

  /**
   * Logs out user and destroys session cookies/tokens.
   */
  public async logout(): Promise<void> {
    try {
      await appFoundationService.request({
        url: '/auth/logout',
        method: 'POST',
        withCredentials: true,
      });
    } catch {
      // Ignore network errors on logout cleanup
    } finally {
      this.clearSession();
      appFoundationService.showToast('info', 'Logged out successfully');
    }
  }

  /**
   * Refreshes JWT access token via refresh token cookie / endpoint.
   */
  public async refreshToken(): Promise<string | null> {
    try {
      const response = await appFoundationService.request<{ accessToken: string }>({
        url: '/auth/refresh',
        method: 'POST',
        withCredentials: true,
      });

      if (response.success && response.data?.accessToken) {
        const token = response.data.accessToken;
        this.setStoredToken(token);
        return token;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Triggers Google OAuth authorization flow.
   */
  public async initiateGoogleLogin(): Promise<string> {
    return googleAuthService.initiateGoogleLogin(true);
  }

  /**
   * Fetches current authenticated user session from server.
   */
  public async fetchCurrentUser(): Promise<AuthUser | null> {
    try {
      return await googleAuthService.fetchCurrentUser();
    } catch {
      return null;
    }
  }

  /**
   * Attempts automatic session restoration on application initialization.
   */
  public async autoLogin(): Promise<AuthUser | null> {
    const user = await this.fetchCurrentUser();
    if (user) {
      this.setStoredUser(user);
      return user;
    }

    // Attempt token refresh if session cookie is available
    const refreshedToken = await this.refreshToken();
    if (refreshedToken) {
      return this.fetchCurrentUser();
    }

    this.clearSession();
    return null;
  }

  /**
   * Checks if current user fulfills role and permission criteria.
   */
  public checkAccess(
    requiredRole?: UserRole | UserRole[],
    requiredPermission?: Permission | Permission[]
  ): boolean {
    const user = this.getStoredUser();
    if (!user) return false;

    if (requiredRole && !appFoundationService.checkRole(user.role as UserRole, requiredRole)) {
      return false;
    }

    if (requiredPermission && !appFoundationService.checkPermission([], requiredPermission)) {
      return false;
    }

    return true;
  }

  /**
   * Storage helpers for tokens and user persistence.
   */
  public getStoredToken(): string | null {
    const remember = appFoundationService.storage<boolean>(STORAGE_KEYS.REMEMBER, undefined, 'local');
    const storageType = remember ? 'local' : 'session';
    return (
      appFoundationService.storage<string>(STORAGE_KEYS.TOKEN, undefined, storageType) ||
      appFoundationService.storage<string>(STORAGE_KEYS.TOKEN, undefined, 'local') ||
      appFoundationService.storage<string>(STORAGE_KEYS.TOKEN, undefined, 'session')
    );
  }

  public setStoredToken(token: string | null, rememberMe = true): void {
    const storageType = rememberMe ? 'local' : 'session';
    appFoundationService.storage(STORAGE_KEYS.REMEMBER, rememberMe, 'local');

    if (token) {
      appFoundationService.storage(STORAGE_KEYS.TOKEN, token, storageType);
    } else {
      appFoundationService.storage(STORAGE_KEYS.TOKEN, null, 'local');
      appFoundationService.storage(STORAGE_KEYS.TOKEN, null, 'session');
    }
  }

  public getStoredUser(): AuthUser | null {
    return (
      appFoundationService.storage<AuthUser>(STORAGE_KEYS.USER, undefined, 'local') ||
      appFoundationService.storage<AuthUser>(STORAGE_KEYS.USER, undefined, 'session')
    );
  }

  private setStoredUser(user: AuthUser | null, rememberMe = true): void {
    const storageType = rememberMe ? 'local' : 'session';
    if (user) {
      appFoundationService.storage(STORAGE_KEYS.USER, user, storageType);
    } else {
      appFoundationService.storage(STORAGE_KEYS.USER, null, 'local');
      appFoundationService.storage(STORAGE_KEYS.USER, null, 'session');
    }
  }

  public clearSession(): void {
    appFoundationService.storage(STORAGE_KEYS.TOKEN, null, 'local');
    appFoundationService.storage(STORAGE_KEYS.TOKEN, null, 'session');
    appFoundationService.storage(STORAGE_KEYS.USER, null, 'local');
    appFoundationService.storage(STORAGE_KEYS.USER, null, 'session');
    appFoundationService.storage(STORAGE_KEYS.REMEMBER, null, 'local');
  }
}

export const authService = AuthService.getInstance();
