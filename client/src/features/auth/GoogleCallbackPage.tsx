import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import AuthLayout from './AuthLayout.js';
import { authService } from './auth.service.js';
import { extractOAuthErrorFromUrl, cleanOAuthQueryParams } from '../../utils/oauth.js';
import { setCredentials } from './auth.slice.js';

export const GoogleCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const processOAuthCallback = async () => {
      // Extract any OAuth errors from query params first
      const oauthError = extractOAuthErrorFromUrl(searchParams);
      if (oauthError) {
        if (isMounted) {
          setErrorMessage(oauthError);
          setStatus('error');
        }
        return;
      }

      // Extract the authorization code from query params
      const code = searchParams.get('code');
      const state = searchParams.get('state') || undefined;

      try {
        if (code) {
          // Step 1: Exchange the authorization code with the backend
          const baseUrl = import.meta.env.VITE_API_URL as string || '/api/v1';
          const callbackEndpoint = `${baseUrl.replace(/\/$/, '')}/auth/google/callback`;

          const exchangeRes = await fetch(callbackEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ code, state }),
          });

          if (!exchangeRes.ok) {
            let errMsg = `Google auth failed (${exchangeRes.status})`;
            try {
              const errData = await exchangeRes.json();
              if (errData?.message) errMsg = errData.message;
            } catch { /* ignore */ }
            throw new Error(errMsg);
          }

          const payload = await exchangeRes.json();
          const userData = payload?.data?.user;
          const accessToken = payload?.data?.accessToken;

          if (userData && isMounted) {
            dispatch(setCredentials({ user: userData, accessToken: accessToken || undefined }));
            if (accessToken) {
              authService.setStoredToken(accessToken, true);
            }
            cleanOAuthQueryParams();
            setStatus('success');
            const destination = userData?.role === 'admin' ? '/admin' : '/dashboard';
            setTimeout(() => {
              navigate(destination, { replace: true });
            }, 800);
            return;
          }
        }

        // Fallback: Try to fetch current user session (e.g. server-side session already set)
        const user = await authService.fetchCurrentUser();
        if (user && isMounted) {
          const token = authService.getStoredToken() || undefined;
          dispatch(setCredentials({ user, accessToken: token }));
          cleanOAuthQueryParams();
          setStatus('success');
          const destination = user?.role === 'admin' ? '/admin' : '/dashboard';
          setTimeout(() => {
            navigate(destination, { replace: true });
          }, 800);
        } else if (isMounted) {
          setErrorMessage('Failed to complete Google authentication. Please try again.');
          setStatus('error');
        }
      } catch (err) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Google authentication processing failed';
          setErrorMessage(msg);
          setStatus('error');
        }
      }
    };

    processOAuthCallback();

    return () => {
      isMounted = false;
    };
  }, [searchParams, dispatch, navigate]);

  return (
    <AuthLayout
      title="Google Authentication"
      subtitle="Finalizing your secure Google login session"
    >
      {status === 'processing' && (
        <div className="text-center py-10 space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto" />
          <p className="text-slate-300 text-sm font-medium">Authenticating with Google...</p>
        </div>
      )}

      {status === 'success' && (
        <div className="text-center py-6 space-y-4">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto text-emerald-400 font-bold text-2xl">
            ✓
          </div>
          <h3 className="text-lg font-semibold text-white">Authentication Successful!</h3>
          <p className="text-slate-400 text-sm">Redirecting to your workspace...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-6 text-center">
          <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mx-auto text-red-400 font-bold text-2xl">
            ✕
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Authentication Failed</h3>
            <p className="text-red-400 text-sm mt-2">{errorMessage || 'An unexpected error occurred during Google sign-in.'}</p>
          </div>
          <div className="flex gap-4 justify-center">
            <Link
              to="/login"
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors text-center"
            >
              Return to Login
            </Link>
          </div>
        </div>
      )}
    </AuthLayout>
  );
};

export default GoogleCallbackPage;
