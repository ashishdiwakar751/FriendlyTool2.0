import React, { useState } from 'react';
import { Smartphone, Monitor, Globe, LogOut, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import type { SessionsProps } from './profile.interface.js';

export const Sessions: React.FC<SessionsProps> = ({
  sessions,
  onRevokeSession,
  onRevokeAllOther,
  isLoading: externalIsLoading,
}) => {
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleRevokeSingle = async (id: string) => {
    setRevokingId(id);
    setFeedback(null);
    try {
      await onRevokeSession(id);
      setFeedback({ type: 'success', text: 'Session revoked successfully.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to revoke session.' });
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllClick = async () => {
    if (!window.confirm('Are you sure you want to log out all other active sessions across devices?')) return;
    setIsRevokingAll(true);
    setFeedback(null);
    try {
      await onRevokeAllOther();
      setFeedback({ type: 'success', text: 'Logged out of all other active sessions.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to revoke other sessions.' });
    } finally {
      setIsRevokingAll(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-indigo-500" />
            Active Login Sessions & Devices
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Monitor device access and immediately log out unrecognized locations.
          </p>
        </div>

        {sessions.filter((s) => !s.isCurrent).length > 0 && (
          <button
            onClick={handleRevokeAllClick}
            disabled={isRevokingAll}
            className="px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 hover:bg-red-100 text-red-600 dark:text-red-300 text-xs font-semibold border border-red-200 dark:border-red-800 transition-colors flex items-center gap-2"
          >
            {isRevokingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
            <span>Log Out All Other Devices</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="space-y-4">
        {sessions.map((session) => (
          <div
            key={session.id}
            className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
              session.isCurrent
                ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800'
                : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-indigo-500 shadow-sm shrink-0">
                {session.browser.toLowerCase().includes('mobile') || session.os.toLowerCase().includes('ios') ? (
                  <Smartphone className="w-6 h-6" />
                ) : (
                  <Monitor className="w-6 h-6" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {session.deviceName}
                  </span>
                  {session.isCurrent && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white uppercase tracking-wider">
                      This Device
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 space-y-0.5">
                  <div>{session.browser} on {session.os}</div>
                  <div className="flex items-center gap-2">
                    <span>IP: {session.ipAddress}</span>
                    <span>•</span>
                    <span>Last Active: {new Date(session.lastActiveAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {!session.isCurrent && (
              <button
                onClick={() => handleRevokeSingle(session.id)}
                disabled={revokingId === session.id}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-red-50 text-slate-700 dark:text-slate-300 hover:text-red-600 text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:border-red-200 transition-colors flex items-center gap-1.5"
              >
                {revokingId === session.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-red-500" />
                ) : (
                  <LogOut className="w-3.5 h-3.5" />
                )}
                <span>Revoke Access</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Sessions;
