import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from './AuthLayout.js';
import { authService } from './auth.service.js';
import { useVerifyEmailForm } from './auth.hooks.js';

export const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>(
    tokenFromUrl ? 'verifying' : 'idle'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useVerifyEmailForm(tokenFromUrl);

  const performVerification = async (tokenToVerify: string) => {
    if (!tokenToVerify) return;
    setStatus('verifying');
    setErrorMessage(null);
    try {
      await authService.verifyEmail({ token: tokenToVerify });
      setStatus('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification failed';
      setErrorMessage(msg);
      setStatus('error');
    }
  };

  useEffect(() => {
    if (tokenFromUrl) {
      performVerification(tokenFromUrl);
    }
  }, [tokenFromUrl]);

  const onSubmitManual = (data: { token: string }) => {
    performVerification(data.token);
  };

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle="Confirming your email address for account security"
    >
      {status === 'verifying' && (
        <div className="text-center py-8 space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto" />
          <p className="text-slate-300 text-sm font-medium">Verifying your token...</p>
        </div>
      )}

      {status === 'success' && (
        <div className="text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto text-emerald-400 font-bold text-2xl">
            ✓
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Email Verified!</h3>
            <p className="text-slate-400 text-sm mt-2">
              Your email address has been successfully verified. You can now access all features.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login', { replace: true })}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all duration-200"
          >
            Continue to Sign In
          </button>
        </div>
      )}

      {(status === 'idle' || status === 'error') && (
        <form onSubmit={handleSubmit(onSubmitManual)} className="space-y-5" noValidate>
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
            <label htmlFor="token" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Verification Token
            </label>
            <input
              id="token"
              type="text"
              placeholder="Paste verification token"
              {...register('token')}
              className={`w-full px-4 py-3 rounded-xl bg-slate-950/70 border ${
                errors.token ? 'border-red-500 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
              } text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all duration-200`}
            />
            {errors.token && <p className="mt-1.5 text-xs text-red-400">{errors.token.message}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all duration-200"
          >
            Verify Email
          </button>

          <p className="text-center text-xs text-slate-400 mt-6">
            Already verified?{' '}
            <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};

export default VerifyEmailPage;
