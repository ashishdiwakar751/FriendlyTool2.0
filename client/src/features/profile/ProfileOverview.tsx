import React from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
  HardDrive,
  Sparkles,
  Smartphone,
  Key,
  User,
  Sliders,
  ChevronRight,
  ArrowUpRight,
  Zap,
  Activity,
  Check,
} from 'lucide-react';
import type { ProfileOverviewProps } from './profile.interface.js';

export const ProfileOverview: React.FC<ProfileOverviewProps> = ({
  user,
  storage,
  billing,
  sessions,
  apiKeys,
  onNavigateTab,
  isLoading,
}) => {
  const activeSessionCount = sessions.length || 1;
  const activeKeyCount = apiKeys.filter((k) => k.status === 'active').length;
  const storagePercentage = storage?.percentage ?? 40;

  return (
    <div className="space-y-6">
      {/* 1. Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Plan Tier Card */}
        <motion.div
          whileHover={{ y: -2 }}
          onClick={() => onNavigateTab('billing')}
          className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-3xl p-5 shadow-lg shadow-indigo-500/10 cursor-pointer relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Subscription</span>
            <Sparkles className="w-5 h-5 opacity-90 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold tracking-tight">{user?.planTier || 'Pro'} Tier</div>
          <p className="text-xs opacity-90 mt-1">
            {billing?.nextBillingDate
              ? `Renews ${new Date(billing.nextBillingDate).toLocaleDateString()}`
              : 'Active Membership'}
          </p>
          <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-white/90">
            <span>Manage plan</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.div>

        {/* Storage Meter Card */}
        <motion.div
          whileHover={{ y: -2 }}
          onClick={() => onNavigateTab('storage')}
          className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Storage Used</span>
            <HardDrive className="w-5 h-5 text-indigo-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {storagePercentage}%
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mt-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${storagePercentage}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>
              {storage
                ? `${(storage.usedBytes / 1073741824).toFixed(1)} GB of ${(storage.totalBytes / 1073741824).toFixed(1)} GB`
                : '4.0 GB of 10.0 GB'}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.div>

        {/* 2FA & Security Card */}
        <motion.div
          whileHover={{ y: -2 }}
          onClick={() => onNavigateTab('security')}
          className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Security Status</span>
            {user?.twoFactorEnabled ? (
              <ShieldCheck className="w-5 h-5 text-emerald-500 group-hover:scale-110 transition-transform" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-amber-500 group-hover:scale-110 transition-transform" />
            )}
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {user?.twoFactorEnabled ? '2FA Enabled' : '2FA Recommended'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {user?.twoFactorEnabled ? 'Your account is strongly protected' : 'Add an extra layer of protection'}
          </p>
          <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <span>Security settings</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.div>

        {/* Active Sessions Card */}
        <motion.div
          whileHover={{ y: -2 }}
          onClick={() => onNavigateTab('sessions')}
          className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Devices</span>
            <Smartphone className="w-5 h-5 text-purple-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {activeSessionCount} {activeSessionCount === 1 ? 'Session' : 'Sessions'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {sessions.find((s) => s.isCurrent)?.deviceName || 'Current Device Active'}
          </p>
          <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <span>Review sessions</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.div>
      </div>

      {/* 2. Quick Navigation Shortcuts Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" />
          Quick Configuration Shortcuts
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => onNavigateTab('personal')}
            className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 border border-slate-200/60 dark:border-slate-800 transition-colors text-left group"
          >
            <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Personal Information
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Update display name, avatar, bio & location
              </div>
            </div>
          </button>

          <button
            onClick={() => onNavigateTab('apikeys')}
            className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 border border-slate-200/60 dark:border-slate-800 transition-colors text-left group"
          >
            <div className="p-2.5 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-300">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                API Key Management
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeKeyCount} active API key{activeKeyCount === 1 ? '' : 's'} configured
              </div>
            </div>
          </button>

          <button
            onClick={() => onNavigateTab('preferences')}
            className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 border border-slate-200/60 dark:border-slate-800 transition-colors text-left group"
          >
            <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                System Preferences
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Theme mode, language & tool defaults
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* 3. Account Health Check & Security Checklist */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-500" />
          Account Security & Setup Health Check
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <Check className="w-4 h-4" />
              </div>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Email Address Verified</span>
            </div>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Complete</span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  user?.twoFactorEnabled ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                }`}
              >
                {user?.twoFactorEnabled ? <Check className="w-4 h-4" /> : '!'}
              </div>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Two-Factor Authentication (2FA)
              </span>
            </div>
            {user?.twoFactorEnabled ? (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Enabled</span>
            ) : (
              <button
                onClick={() => onNavigateTab('security')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                Enable Now <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <Check className="w-4 h-4" />
              </div>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Strong Password Set</span>
            </div>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileOverview;
