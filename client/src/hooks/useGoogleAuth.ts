import { useState, useEffect, useCallback } from 'react';
import {
  googleAuthService,
  AuthUser,
  GoogleAuthService,
} from '../services/googleAuth.service.js';
import {
  cleanOAuthQueryParams,
  extractOAuthErrorFromUrl,
} from '../utils/oauth.js';

export interface UseGoogleAuthReturn {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  loginWithGoogle: (autoRedirect?: boolean) => Promise<string | undefined>;
  fetchUserSession: () => Promise<AuthUser | null>;
  clearError: () => void;
}

/**
 * Reusable React custom hook for managing Google OAuth operations, URL error checking,
 * and user session state.
 */
export const useGoogleAuth = (
  service: GoogleAuthService = googleAuthService
): UseGoogleAuthReturn => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Triggers Google Login flow via GoogleAuthService.
   */
  const loginWithGoogle = useCallback(
    async (autoRedirect = true): Promise<string | undefined> => {
      setLoading(true);
      setError(null);
      try {
        const authUrl = await service.initiateGoogleLogin(autoRedirect);
        return authUrl;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Google login failed';
        setError(message);
        return undefined;
      } finally {
        setLoading(false);
      }
    },
    [service]
  );

  /**
   * Fetches the current authenticated user session from backend.
   */
  const fetchUserSession = useCallback(async (): Promise<AuthUser | null> => {
    setLoading(true);
    try {
      const currentUser = await service.fetchCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch user session';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [service]);

  /**
   * Checks for OAuth errors in URL query params on mount/redirect.
   */
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const urlError = extractOAuthErrorFromUrl(window.location.search);

    if (urlError) {
      setError(urlError);
      cleanOAuthQueryParams();
    }
  }, []);

  return {
    user,
    loading,
    error,
    loginWithGoogle,
    fetchUserSession,
    clearError,
  };
};
