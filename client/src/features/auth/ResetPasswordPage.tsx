import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from './AuthLayout.js';
import { authService } from './auth.service.js';
import { useResetPasswordForm } from './auth.hooks.js';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useResetPasswordForm(tokenFromUrl);

  const passwordValue = watch('newPassword', '');

  const passwordRules = [
    { label: 'At least 8 characters', met: passwordValue.length >= 8 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(passwordValue) },
    { label: 'One lowercase letter', met: /[a-z]/.test(passwordValue) },
    { label: 'One number', met: /[0-9]/.test(passwordValue) },
    { label: 'One special character', met: /[^a-zA-Z0-9]/.test(passwordValue) },
  ];

  const onSubmit = async (data: { token: string; newPassword: string; confirmPassword?: string }) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await authService.resetPassword({
        token: data.token || tokenFromUrl,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Password reset failed';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set New Password"
      subtitle="Please enter and confirm your new password below"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-red-400 hover:text-red-300 font-bold ml-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* Hidden or Manual Token input */}
        {!tokenFromUrl && (
          <div>
            <label htmlFor="token" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Reset Token
            </label>
            <input
              id="token"
              type="text"
              placeholder="Paste your reset token"
              {...register('token')}
              className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
                errors.token ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
              } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
            />
            {errors.token && <p className="mt-1.5 text-xs text-red-400">{errors.token.message}</p>}
          </div>
        )}

        {/* New Password Field */}
        <div>
          <label htmlFor="newPassword" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            New Password
          </label>
          <input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            {...register('newPassword')}
            className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
              errors.newPassword ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
            } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
          />
          {errors.newPassword && <p className="mt-1.5 text-xs text-red-400">{errors.newPassword.message}</p>}

          {/* Password Strength Tracker */}
          {passwordValue.length > 0 && (
            <div className="mt-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800 space-y-1.5">
              <p className="text-xs font-semibold text-slate-400 mb-1">Password Requirements:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {passwordRules.map((rule, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-xs">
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
            Confirm New Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            {...register('confirmPassword')}
            className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
              errors.confirmPassword ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
            } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
          />
          {errors.confirmPassword && (
            <p className="mt-1.5 text-xs text-red-400">{errors.confirmPassword.message}</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Updating Password...</span>
            </>
          ) : (
            <span>Reset Password</span>
          )}
        </button>

        <p className="text-center text-xs text-slate-400 mt-6">
          Return to{' '}
          <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
