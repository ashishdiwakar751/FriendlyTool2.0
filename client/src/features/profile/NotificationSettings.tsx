import React, { useState } from 'react';
import { Bell, Mail, ShieldAlert, CheckCircle2, Volume2, Sparkles, Clock, Loader2 } from 'lucide-react';
import type { NotificationSettingsProps } from './profile.interface.js';
import type { NotificationPreferencesData } from './profile.types.js';

export const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  notifications,
  onUpdateNotifications,
  isLoading: externalIsLoading,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [securityEmail, setSecurityEmail] = useState(notifications?.emailSecurityAlerts ?? true);
  const [toolCompletion, setToolCompletion] = useState(notifications?.emailToolCompletion ?? true);
  const [weeklySummary, setWeeklySummary] = useState(notifications?.emailWeeklySummary ?? false);
  const [marketing, setMarketing] = useState(notifications?.emailMarketing ?? false);
  const [webPush, setWebPush] = useState(notifications?.webPushEnabled ?? true);
  const [sound, setSound] = useState(notifications?.soundEnabled ?? true);
  const [digest, setDigest] = useState<'instant' | 'daily' | 'weekly'>(notifications?.digestFrequency || 'daily');

  const handleToggle = async (updated: Partial<NotificationPreferencesData>) => {
    setIsSaving(true);
    setFeedback(null);
    try {
      await onUpdateNotifications({
        emailSecurityAlerts: securityEmail,
        emailToolCompletion: toolCompletion,
        emailWeeklySummary: weeklySummary,
        emailMarketing: marketing,
        webPushEnabled: webPush,
        soundEnabled: sound,
        digestFrequency: digest,
        ...updated,
      });
      setFeedback('Notification settings updated.');
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setFeedback('Failed to update notification settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-500" />
            Notification Preferences & Delivery Rules
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Choose what alerts you receive and how often notifications are dispatched.
          </p>
        </div>

        {feedback && (
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-4 h-4" />
            {feedback}
          </span>
        )}
      </div>

      {/* 1. Email Notifications */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <Mail className="w-4 h-4" />
          Email Notifications
        </h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Account Security Alerts</span>
                <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-600">
                  Critical
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Immediate email notifications for password changes, new logins, and security updates
              </div>
            </div>
            <input
              type="checkbox"
              checked={securityEmail}
              onChange={(e) => {
                setSecurityEmail(e.target.checked);
                handleToggle({ emailSecurityAlerts: e.target.checked });
              }}
              className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Batch Tool Task Completion</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Get notified when heavy asynchronous conversions or batch operations complete
              </div>
            </div>
            <input
              type="checkbox"
              checked={toolCompletion}
              onChange={(e) => {
                setToolCompletion(e.target.checked);
                handleToggle({ emailToolCompletion: e.target.checked });
              }}
              className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Weekly Usage Digest</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Weekly summary of files processed, storage saved, and AI credits utilized
              </div>
            </div>
            <input
              type="checkbox"
              checked={weeklySummary}
              onChange={(e) => {
                setWeeklySummary(e.target.checked);
                handleToggle({ emailWeeklySummary: e.target.checked });
              }}
              className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* 2. Web Push & In-App Alerts */}
      <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <Bell className="w-4 h-4" />
          Browser & Push Notifications
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Web Push Notifications</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Desktop push alerts</div>
            </div>
            <input
              type="checkbox"
              checked={webPush}
              onChange={(e) => {
                setWebPush(e.target.checked);
                handleToggle({ webPushEnabled: e.target.checked });
              }}
              className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Sound Notifications</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Audio feedback sound effect</div>
            </div>
            <input
              type="checkbox"
              checked={sound}
              onChange={(e) => {
                setSound(e.target.checked);
                handleToggle({ soundEnabled: e.target.checked });
              }}
              className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettings;
