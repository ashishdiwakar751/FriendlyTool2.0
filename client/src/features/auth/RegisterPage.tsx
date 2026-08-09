import React, { useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout.js';
import { useAuth, useRegisterForm } from './auth.hooks.js';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register: registerUser, googleLogin, isLoading, isAuthenticated, error, clearError, user } = useAuth();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useRegisterForm();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const destination = user?.role === 'admin' ? '/admin' : '/dashboard';
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const passwordValue = watch('password', '') || '';

  // Memoized Password rules validation logic for performance
  const passwordRules = useMemo(
    () => [
      { label: 'At least 8 characters', met: passwordValue.length >= 8 },
      { label: 'One uppercase letter', met: /[A-Z]/.test(passwordValue) },
      { label: 'One lowercase letter', met: /[a-z]/.test(passwordValue) },
      { label: 'One number', met: /[0-9]/.test(passwordValue) },
      { label: 'One special character', met: /[^a-zA-Z0-9]/.test(passwordValue) },
    ],
    [passwordValue]
  );

  const onSubmit = async (data: { name: string; email: string; password: string }) => {
    try {
      clearError();
      const res = await registerUser(data);
      const destination = res?.user?.role === 'admin' ? '/admin' : '/dashboard';
      navigate(destination, { replace: true });
    } catch {
      // Error handled by hook state / toast
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      await googleLogin();
    } catch {
      // Error handled by service
    }
  };

  return (
    <AuthLayout title="Create an account" subtitle="Join FriendlyTool and start building faster today">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              aria-label="Close error"
              className="text-red-400 hover:text-red-300 font-bold ml-2 focus:outline-none"
            >
              ✕
            </button>
          </div>
        )}

        {/* Name Field */}
        <div>
          <label htmlFor="name" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Full Name
          </label>
          <input
            id="name"
            type="text"
            placeholder="John Doe"
            aria-invalid={errors.name ? 'true' : 'false'}
            aria-describedby={errors.name ? 'name-error' : undefined}
            {...register('name')}
            className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
              errors.name ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
            } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
          />
          {errors.name && (
            <p id="name-error" role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.name.message}
            </p>
          )}
        </div>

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
          <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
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

          {/* Password Strength Tracker */}
          {passwordValue.length > 0 && (
            <div className="mt-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800 space-y-1.5">
              <p className="text-xs font-semibold text-slate-400 mb-1">Password Requirements:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {passwordRules.map((rule) => (
                  <div key={rule.label} className="flex items-center gap-1.5 text-xs">
                    <span className={rule.met ? 'text-emerald-400' : 'text-slate-600'}>
                      {rule.met ? '✓' : '○'}
                    </span>
                    <span className={rule.met ? 'text-slate-300' : 'text-slate-500'}>{rule.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Confirm Password Field */}
        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            aria-invalid={errors.confirmPassword ? 'true' : 'false'}
            aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
            {...register('confirmPassword')}
            className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
              errors.confirmPassword ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
            } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
          />
          {errors.confirmPassword && (
            <p id="confirm-password-error" role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Creating Account...</span>
            </>
          ) : (
            <span>Create Account</span>
          )}
        </button>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-slate-900 px-3 text-slate-500 font-medium">Or register with</span>
          </div>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignUp}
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
          <span>Sign up with Google</span>
        </button>

        {/* Existing Account Link */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;

