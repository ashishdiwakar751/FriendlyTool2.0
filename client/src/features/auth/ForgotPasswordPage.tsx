import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from './AuthLayout.js';
import { authService } from './auth.service.js';
import { useForgotPasswordForm } from './auth.hooks.js';

export const ForgotPasswordPage: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForgotPasswordForm();

  const onSubmit = async (data: { email: string }) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await authService.forgotPassword(data);
      setIsSubmitted(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed. Please try again.';
      setErrorMessage(msg);
    }
    setIsSubmitting(false);
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Enter your registered email address to receive password reset instructions"
    >
      {isSubmitted ? (
        <div className="text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto text-emerald-400 font-bold text-2xl">
            ✓
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Check Your Email</h3>
            <p className="text-slate-400 text-sm mt-2 leading-relaxed">
              If an account exists for that email address, we've sent password reset instructions to help you regain access.
            </p>
          </div>
          <Link
            to="/login"
            className="block w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors text-center"
          >
            Back to Sign In
          </Link>
        </div>
      ) : (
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

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              {...register('email')}
              className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
                errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
              } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
            />
            {errors.email && <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Sending Reset Link...</span>
              </>
            ) : (
              <span>Send Reset Link</span>
            )}
          </button>

          <p className="text-center text-xs text-slate-400 mt-6">
            Remember your password?{' '}
            <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
