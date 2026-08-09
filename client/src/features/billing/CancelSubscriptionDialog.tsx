/**
 * Phase 11.5 — Billing UI
 * Cancel Subscription Modal Dialog Component
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, ShieldAlert, Check } from 'lucide-react';
import type { CancelSubscriptionDialogProps } from './billing.interface.js';

export const CancelSubscriptionDialog: React.FC<CancelSubscriptionDialogProps> = ({
  isOpen,
  onClose,
  subscription,
  onConfirmCancel,
}) => {
  const [reason, setReason] = useState('Too expensive');
  const [feedback, setFeedback] = useState('');
  const [immediate, setImmediate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const reasonsList = [
    'Too expensive',
    'Missing key features',
    'Switching to an alternative service',
    'Temporary project finished',
    'Technical issues or bugs',
    'Other reason',
  ];

  const handleCancel = async () => {
    setIsSubmitting(true);
    try {
      await onConfirmCancel(reason, feedback, immediate);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title Header */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
              <AlertTriangle className="w-3.5 h-3.5" />
              Cancel Subscription
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Cancel {subscription.planName}?
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              We're sorry to see you go. Please let us know how we can improve.
            </p>
          </div>

          {/* Reason radio options */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Primary reason for cancellation
            </label>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {reasonsList.map((r) => (
                <label
                  key={r}
                  onClick={() => setReason(r)}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                    reason === r
                      ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancel_reason"
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-rose-600"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Additional feedback */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Additional Feedback (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="What could we have done better?"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Timing toggle */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Immediate Cancellation</span>
              <input
                type="checkbox"
                checked={immediate}
                onChange={(e) => setImmediate(e.target.checked)}
                className="w-4 h-4 accent-rose-600 rounded"
              />
            </label>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {immediate
                ? 'Your access will end immediately. No refunds issued for remaining days.'
                : `You will retain access to your plan until ${subscription.nextBillingDate}.`}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-xs font-bold rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Keep Subscription
            </button>

            <button
              type="button"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="flex-1 py-3 text-xs font-bold rounded-2xl bg-rose-600 hover:bg-rose-500 text-white shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Canceling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
