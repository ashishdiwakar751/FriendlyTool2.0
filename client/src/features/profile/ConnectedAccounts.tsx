import React, { useState } from 'react';
import { Link, CheckCircle2, AlertCircle, Loader2, Unlink } from 'lucide-react';
import type { ConnectedAccountsProps } from './profile.interface.js';

export const ConnectedAccounts: React.FC<ConnectedAccountsProps> = ({
  accounts,
  onDisconnect,
  onConnect,
  isLoading: externalIsLoading,
}) => {
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleDisconnectClick = async (id: string, providerName: string) => {
    setLoadingProvider(id);
    setFeedback(null);
    try {
      await onDisconnect(id);
      setFeedback({ type: 'success', text: `Disconnected ${providerName} account.` });
    } catch {
      setFeedback({ type: 'error', text: `Failed to disconnect ${providerName}.` });
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleConnectClick = async (provider: string) => {
    setLoadingProvider(provider);
    setFeedback(null);
    try {
      await onConnect(provider);
      setFeedback({ type: 'success', text: `Connected ${provider} account.` });
    } catch {
      setFeedback({ type: 'error', text: `Failed to connect ${provider}.` });
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Link className="w-5 h-5 text-indigo-500" />
          Connected Accounts & Single Sign-On (SSO)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Link external social accounts for seamless 1-click authentication.
        </p>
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
        {accounts.map((acc) => {
          const isConnected = acc.status === 'connected';
          const isBusy = loadingProvider === acc.id || loadingProvider === acc.provider;

          return (
            <div
              key={acc.id}
              className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xl font-bold uppercase shrink-0 shadow-sm">
                  {acc.provider === 'google' && '🌐'}
                  {acc.provider === 'github' && '🐙'}
                  {acc.provider === 'microsoft' && '🪟'}
                  {acc.provider === 'apple' && '🍏'}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold capitalize text-slate-900 dark:text-white">
                      {acc.provider} Login
                    </span>
                    {isConnected ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                        Connected
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-500">
                        Not Linked
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {isConnected
                      ? acc.displayName || acc.email
                      : `Link your ${acc.provider} account for easy access`}
                  </div>
                </div>
              </div>

              <div>
                {isConnected ? (
                  <button
                    onClick={() => handleDisconnectClick(acc.id, acc.provider)}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:border-red-200 transition-colors flex items-center gap-2"
                  >
                    {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlink className="w-3.5 h-3.5" />}
                    <span>Disconnect</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleConnectClick(acc.provider)}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors flex items-center gap-2"
                  >
                    {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Connect Account</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ConnectedAccounts;
