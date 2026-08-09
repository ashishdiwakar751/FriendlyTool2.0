import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Lock, Key, Smartphone, CheckCircle2, AlertCircle, Loader2, Copy, Download, QrCode } from 'lucide-react';
import type { SecuritySettingsProps } from './profile.interface.js';
import type { ChangePasswordPayload } from './profile.types.js';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const SecuritySettings: React.FC<SecuritySettingsProps> = ({
  user,
  onChangePassword,
  onToggle2FA,
  isLoading: externalIsLoading,
}) => {
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [isToggling2FA, setIsToggling2FA] = useState(false);
  const [passFeedback, setPassFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<{ qrCodeUrl?: string; secret?: string } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ChangePasswordPayload>({
    resolver: zodResolver(passwordSchema),
  });

  const newPassValue = watch('newPassword', '');

  // Password Strength Meter Calculations
  const hasMinLength = newPassValue.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassValue);
  const hasLower = /[a-z]/.test(newPassValue);
  const hasNumber = /[0-9]/.test(newPassValue);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassValue);

  const strengthScore = [hasMinLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

  const onPassSubmit = async (data: ChangePasswordPayload) => {
    setIsChangingPass(true);
    setPassFeedback(null);
    try {
      await onChangePassword(data);
      setPassFeedback({ type: 'success', text: 'Password has been changed successfully.' });
      reset();
    } catch {
      setPassFeedback({ type: 'error', text: 'Failed to change password. Please verify current password.' });
    } finally {
      setIsChangingPass(false);
    }
  };

  const handle2FAToggleClick = async () => {
    setIsToggling2FA(true);
    try {
      const willEnable = !user?.twoFactorEnabled;
      const res = await onToggle2FA(willEnable);
      if (willEnable && res) {
        setQrCodeData(res);
        setShow2FAModal(true);
      }
    } catch {
      // Handled
    } finally {
      setIsToggling2FA(false);
    }
  };

  const copySecretToClipboard = () => {
    if (qrCodeData?.secret) {
      navigator.clipboard.writeText(qrCodeData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Change Password Section */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-indigo-500" />
            Password & Credential Security
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Update your password regularly to maintain maximum account defense.
          </p>
        </div>

        {passFeedback && (
          <div
            className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-medium ${
              passFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
            }`}
          >
            {passFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            )}
            <span>{passFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onPassSubmit)} className="space-y-4 max-w-xl">
          {/* Current Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <Key className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="password"
                {...register('currentPassword')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="••••••••••••"
              />
            </div>
            {errors.currentPassword && (
              <p className="text-[11px] text-red-500 mt-1">{errors.currentPassword.message}</p>
            )}
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="password"
                {...register('newPassword')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="••••••••••••"
              />
            </div>
            {errors.newPassword && (
              <p className="text-[11px] text-red-500 mt-1">{errors.newPassword.message}</p>
            )}

            {/* Strength Meter Bar */}
            {newPassValue && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>Password Strength</span>
                  <span
                    className={
                      strengthScore <= 2
                        ? 'text-red-500 font-bold'
                        : strengthScore <= 4
                        ? 'text-amber-500 font-bold'
                        : 'text-emerald-500 font-bold'
                    }
                  >
                    {strengthScore <= 2 ? 'Weak' : strengthScore <= 4 ? 'Medium' : 'Strong'}
                  </span>
                </div>
                <div className="flex gap-1 h-1.5 w-full">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-full transition-all ${
                        lvl <= strengthScore
                          ? strengthScore <= 2
                            ? 'bg-red-500'
                            : strengthScore <= 4
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="password"
                {...register('confirmPassword')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="••••••••••••"
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-[11px] text-red-500 mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isChangingPass}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
            >
              {isChangingPass && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </div>

      {/* 2. Two-Factor Authentication (2FA) Section */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Two-Factor Authentication (2FA)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Protect your account using an authenticator app (Google Authenticator, Authy, etc.).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handle2FAToggleClick}
            disabled={isToggling2FA}
            className={`px-5 py-2.5 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 ${
              user?.twoFactorEnabled
                ? 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-300 hover:bg-red-100 border border-red-200 dark:border-red-800'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
            }`}
          >
            {isToggling2FA && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{user?.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA Protection'}</span>
          </button>
        </div>

        {/* 2FA Setup QR Code Modal */}
        {show2FAModal && qrCodeData && (
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <QrCode className="w-5 h-5 text-indigo-500" />
              <span>Scan QR Code with your Authenticator App</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-md">
                <img src={qrCodeData.qrCodeUrl} alt="2FA QR Code" className="w-36 h-36" />
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <p>
                  1. Open your authenticator app on your phone.
                  <br />
                  2. Scan the QR code or manually enter the secret key below.
                </p>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 font-mono text-slate-900 dark:text-indigo-300">
                  <span>{qrCodeData.secret}</span>
                  <button
                    onClick={copySecretToClipboard}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    title="Copy Secret"
                  >
                    {copiedSecret ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  onClick={() => setShow2FAModal(false)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold"
                >
                  Done Scanning
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SecuritySettings;
