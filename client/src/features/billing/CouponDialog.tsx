/**
 * Phase 11.5 — Billing UI
 * Promo & Coupon Code Modal Dialog Component
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tag, X, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import type { CouponDialogProps } from './billing.interface.js';

export const CouponDialog: React.FC<CouponDialogProps> = ({
  isOpen,
  onClose,
  onApplyCoupon,
}) => {
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onApplyCoupon(code.trim());
      setCode('');
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to validate coupon code.');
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
          className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6"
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
            <div className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
              <Tag className="w-3.5 h-3.5" />
              Apply Coupon
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Redeem Promo Code
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Enter your promotional coupon code to apply discounts to your billing plan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Coupon Code
              </label>
              <input
                type="text"
                placeholder="e.g. WELCOME20, SAVE50"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setErrorMessage(null);
                }}
                className="w-full px-4 py-3 text-sm font-mono uppercase tracking-wider rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* Error banner */}
            {errorMessage && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Sample hints */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Available Demo Codes:
              </div>
              <div className="flex flex-wrap gap-2 pt-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setCode('WELCOME20')}
                  className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold"
                >
                  WELCOME20 (20% OFF)
                </button>
                <button
                  type="button"
                  onClick={() => setCode('SAVE50')}
                  className="px-2.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold"
                >
                  SAVE50 (50% OFF)
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 text-xs font-bold rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !code.trim()}
                className="flex-1 py-3 text-xs font-bold rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                {isSubmitting ? 'Validating...' : 'Apply Coupon'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
