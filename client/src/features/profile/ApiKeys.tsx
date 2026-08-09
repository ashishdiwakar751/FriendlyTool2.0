import React, { useState } from 'react';
import { Key, Plus, Copy, Trash2, CheckCircle2, ShieldAlert, AlertCircle, Loader2, Eye } from 'lucide-react';
import type { ApiKeysProps } from './profile.interface.js';
import type { ApiKeyScope, CreateApiKeyPayload } from './profile.types.js';

export const ApiKeys: React.FC<ApiKeysProps> = ({
  apiKeys,
  onCreateKey,
  onRevokeKey,
  isLoading: externalIsLoading,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>(['read', 'tools']);
  const [isCreating, setIsCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [generatedSecret, setGeneratedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleScopeToggle = (scope: ApiKeyScope) => {
    if (selectedScopes.includes(scope)) {
      setSelectedScopes(selectedScopes.filter((s) => s !== scope));
    } else {
      setSelectedScopes([...selectedScopes, scope]);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;

    setIsCreating(true);
    setFeedback(null);
    try {
      const res = await onCreateKey({ name: keyName, scopes: selectedScopes });
      setGeneratedSecret(res.secretKey);
      setShowCreateModal(false);
      setKeyName('');
      setFeedback({ type: 'success', text: 'API Key generated successfully.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to generate API key.' });
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevokeClick = async (id: string) => {
    setRevokingId(id);
    try {
      await onRevokeKey(id);
      setFeedback({ type: 'success', text: 'API key revoked successfully.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to revoke API key.' });
    } finally {
      setRevokingId(null);
    }
  };

  const copySecret = () => {
    if (generatedSecret) {
      navigator.clipboard.writeText(generatedSecret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-indigo-500" />
            API Access Keys
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage developer API keys for programmatic automation and external SDK integrations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Generate New Key</span>
        </button>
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

      {/* Secret Key One-Time Display Banner */}
      {generatedSecret && (
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <span>Copy Secret API Key (Shown Once)</span>
          </div>
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Please store this key securely. You will not be able to view it again.
          </p>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 flex items-center justify-between font-mono text-xs text-slate-900 dark:text-amber-300">
            <span className="truncate mr-2">{generatedSecret}</span>
            <button
              onClick={copySecret}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              {copiedSecret ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSecret ? 'Copied' : 'Copy Key'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Active API Keys Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Key Name</th>
              <th className="pb-3">Prefix</th>
              <th className="pb-3">Scopes</th>
              <th className="pb-3">Created</th>
              <th className="pb-3">Last Used</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {apiKeys.map((keyItem) => (
              <tr key={keyItem.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                <td className="py-4 font-semibold text-slate-900 dark:text-white">
                  {keyItem.name}
                </td>
                <td className="py-4 font-mono text-slate-500 dark:text-slate-400">
                  {keyItem.prefix}
                </td>
                <td className="py-4">
                  <div className="flex flex-wrap gap-1">
                    {keyItem.scopes.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-4 text-slate-500">
                  {new Date(keyItem.createdAt).toLocaleDateString()}
                </td>
                <td className="py-4 text-slate-500">
                  {keyItem.lastUsedAt ? new Date(keyItem.lastUsedAt).toLocaleDateString() : 'Never'}
                </td>
                <td className="py-4 text-right">
                  <button
                    onClick={() => handleRevokeClick(keyItem.id)}
                    disabled={revokingId === keyItem.id}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                    title="Revoke Key"
                  >
                    {revokingId === keyItem.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Key Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Generate New API Key
            </h3>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Key Identifier Name
                </label>
                <input
                  type="text"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="e.g. Production Webhook Server"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Permissions Scopes
                </label>
                <div className="space-y-2">
                  {(['read', 'write', 'tools', 'admin'] as ApiKeyScope[]).map((scope) => (
                    <label
                      key={scope}
                      className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedScopes.includes(scope)}
                        onChange={() => handleScopeToggle(scope)}
                        className="w-4 h-4 text-indigo-600 rounded"
                      />
                      <span className="capitalize">{scope} Access</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-2"
                >
                  {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Generate Key</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApiKeys;
