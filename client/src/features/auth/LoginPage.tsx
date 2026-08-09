import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import AuthLayout from './AuthLayout.js';
import { useAuth, useLoginForm } from './auth.hooks.js';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, googleLogin, isLoading, isAuthenticated, error, clearError, user } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useLoginForm();

  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/dashboard';

  const getDestination = (userRole?: string, targetFrom?: string) => {
    const defaultRoute = userRole === 'admin' ? '/admin' : '/dashboard';
    if (targetFrom && targetFrom !== '/dashboard' && targetFrom !== '/login') {
      return targetFrom;
    }
    return defaultRoute;
  };

  // Redirect authenticated users away from Login page
  useEffect(() => {
    if (isAuthenticated) {
      const destination = getDestination(user?.role, from);
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, navigate, from, user]);

  const onSubmit = async (data: { email: string; password: string; rememberMe?: boolean }) => {
    try {
      clearError();
      const res = await login(data);
      const destination = getDestination(res?.user?.role, from);
      navigate(destination, { replace: true });
    } catch {
      // Errors handled via useAuth state and toasts
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await googleLogin();
    } catch {
      // Toast displayed by service
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to access your FriendlyTool workspace">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="text-red-400 hover:text-red-300 font-bold ml-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* Email Field */}
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={errors.email ? 'true' : 'false'}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
            className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
              errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
            } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
          />
          {errors.email && (
            <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={errors.password ? 'true' : 'false'}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
            className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
              errors.password ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
            } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
          />
          {errors.password && (
            <p id="password-error" role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember Me Checkbox */}
        <div className="flex items-center">
          <input
            id="rememberMe"
            type="checkbox"
            {...register('rememberMe')}
            className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900"
          />
          <label htmlFor="rememberMe" className="ml-2 text-sm text-slate-300 select-none">
            Remember me for 30 days
          </label>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign In</span>
          )}
        </button>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-slate-900 px-3 text-slate-500 font-medium">Or continue with</span>
          </div>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors flex items-center justify-center gap-3"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
            />
            <path
              fill="#FBBC05"
              d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.4 0 15.3s.7 5.6 1.9 8l3.7-2.9c-.6-.7-1.1-1.6-1.4-2.6z"
            />
            <path
              fill="#34A853"
              d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16c1.8 3.7 5.6 6.3 10.1 6.3z"
            />
          </svg>
          <span>Sign in with Google</span>
        </button>

        {/* Registration Link */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
            Create account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
