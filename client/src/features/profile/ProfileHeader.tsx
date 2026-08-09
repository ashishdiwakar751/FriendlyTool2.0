import React, { useRef } from 'react';
import { Camera, CheckCircle2, ShieldAlert, Sparkles, Mail, HardDrive, Edit3 } from 'lucide-react';
import type { ProfileHeaderProps } from './profile.interface.js';

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  user,
  storage,
  onAvatarUpload,
  onVerifyEmail,
  isLoading,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && onAvatarUpload) {
      onAvatarUpload(e.target.files[0]);
    }
  };

  const formattedStorage = storage
    ? `${(storage.usedBytes / 1073741824).toFixed(1)} GB of ${(storage.totalBytes / 1073741824).toFixed(1)} GB`
    : '4.0 GB of 10.0 GB';

  return (
    <div className="relative bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm mb-6">
      {/* Top Decorative Gradient Banner */}
      <div className="h-32 sm:h-40 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md text-white border border-white/30">
            <Sparkles className="w-3.5 h-3.5" />
            {user?.planTier || 'Pro'} Member
          </span>
        </div>
      </div>

      {/* Main Header Content */}
      <div className="px-6 sm:px-8 pb-6 pt-0 relative">
        <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-4">
          {/* Avatar Container */}
          <div className="relative group">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden ring-4 ring-white dark:ring-slate-900 shadow-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center relative">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-slate-500 dark:text-slate-400 uppercase">
                  {user?.name ? user.name.slice(0, 2) : 'US'}
                </span>
              )}

              {/* Avatar Overlay Change Trigger */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-slate-900/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                title="Change Avatar"
              >
                <Camera className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-semibold">Change</span>
              </button>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            {/* Status Indicator */}
            <div className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 ring-4 ring-white dark:ring-slate-900" title="Online" />
          </div>

          {/* Quick Metrics & Actions */}
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 w-full sm:w-auto">
            {/* Storage Meter Badge */}
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
              <HardDrive className="w-4 h-4 text-indigo-500" />
              <span>{formattedStorage}</span>
            </div>

            {/* Email Verification Status */}
            {!user?.isEmailVerified && onVerifyEmail && (
              <button
                onClick={onVerifyEmail}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs font-semibold border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors"
              >
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <span>Verify Email</span>
              </button>
            )}
          </div>
        </div>

        {/* User Information Text */}
        <div className="text-center sm:text-left space-y-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {user?.name || 'Loading Profile...'}
            </h1>
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                @{user?.username || 'user'}
              </span>
              {user?.isEmailVerified ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="w-4 h-4" />
                  Unverified Email
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            {user?.bio || 'No bio specified. Edit personal information to add a description.'}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              {user?.email || 'user@example.com'}
            </span>
            {user?.location && (
              <span>📍 {user.location}</span>
            )}
            {user?.createdAt && (
              <span>Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeader;
