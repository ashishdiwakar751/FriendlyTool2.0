import { getGoogleLoginEndpoint, redirectToUrl } from '../utils/oauth.js';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  isVerified: boolean;
  isPremium: boolean;
  loginProvider: string;
  profileImage?: string;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiResponsePayload<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
}

export interface GoogleLoginUrlData {
  url: string;
}

export class GoogleAuthService {
  /**
   * Fetches Google Authorization URL from backend and redirects the user browser.
   * @param autoRedirect If true, automatically navigates to Google Auth URL (default: true).
   * @returns Authorization URL string.
   */
  public async initiateGoogleLogin(autoRedirect = true): Promise<string> {
    const endpoint = getGoogleLoginEndpoint();

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Failed to initiate Google Login (${response.status})`;
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.message) {
          errorMessage = parsed.message;
        }
      } catch {
        // Fallback to raw response text if JSON parsing fails
      }
      throw new Error(errorMessage);
    }

    const payload = (await response.json()) as ApiResponsePayload<GoogleLoginUrlData>;

    if (!payload.data?.url) {
      throw new Error('Google authorization URL not returned from backend');
    }

    if (autoRedirect) {
      redirectToUrl(payload.data.url);
    }

    return payload.data.url;
  }

  /**
   * Fetches current authenticated user session from backend.
   * @returns AuthUser payload or null if unauthorized.
   */
  public async fetchCurrentUser(): Promise<AuthUser | null> {
    const baseUrl = getGoogleLoginEndpoint().replace(/\/auth\/google$/, '');
    const endpoint = `${baseUrl}/auth/me`;

    const token =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('ft_access_token') || sessionStorage.getItem('ft_access_token')
        : null;

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (token) {
      const cleanToken = token.replace(/^"(.*)"$/, '$1');
      headers['Authorization'] = `Bearer ${cleanToken}`;
    }

    const response = await fetch(endpoint, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (response.status === 401 || response.status === 403) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch authenticated user session (${response.status})`);
    }

    const payload = (await response.json()) as ApiResponsePayload<AuthUser>;
    return payload.data;
  }
}

export const googleAuthService = new GoogleAuthService();
