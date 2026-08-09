import React, { useState } from 'react';
import { AlertTriangle, Trash2, X, Lock, Loader2 } from 'lucide-react';
import type { DeleteAccountDialogProps } from './profile.interface.js';

export const DeleteAccountDialog: React.FC<DeleteAccountDialogProps> = ({
  isOpen,
  onClose,
  onConfirmDelete,
  userEmail,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isFormValid = confirmText === 'DELETE';

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setIsDeleting(true);
    setError(null);
    try {
      await onConfirmDelete({
        confirmationText: confirmText,
        password,
        reason,
      });
      onClose();
    } catch {
      setError('Failed to delete account. Please verify your password.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-red-200 dark:border-red-900/50 shadow-2xl space-y-6 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-600 dark:text-red-400">
                Delete Account Permanently
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Danger Zone Action • Irreversible Data Loss
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Alert Box */}
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-800 dark:text-red-300 space-y-1.5">
          <p className="font-bold">This action cannot be undone. Proceeding will permanently:</p>
          <ul className="list-disc list-inside space-y-1 opacity-90 pl-1">
            <li>Delete all your uploaded documents and processed tool output files</li>
            <li>Revoke all API keys, subscriptions, and active login sessions</li>
            <li>Purge all usage logs, download history, and account settings</li>
          </ul>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-100 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleDeleteSubmit} className="space-y-4">
          {/* Reason selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Reason for leaving (Optional)
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-red-500"
            >
              <option value="">Select a reason...</option>
              <option value="no_longer_needed">No longer need the service</option>
              <option value="missing_features">Missing required features</option>
              <option value="pricing">Pricing or subscription cost</option>
              <option value="privacy">Privacy concerns</option>
              <option value="other">Other reason</option>
            </select>
          </div>

          {/* Password confirmation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Enter Account Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          {/* Confirmation Text Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Type <span className="font-mono text-red-600 dark:text-red-400 font-bold">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono font-bold focus:ring-2 focus:ring-red-500 uppercase"
              required
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isFormValid || isDeleting}
              className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold shadow-lg shadow-red-600/20 transition-all flex items-center gap-2"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>Permanently Delete Account</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DeleteAccountDialog;
