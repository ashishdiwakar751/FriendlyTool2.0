/**
 * Phase 11.5 — Billing UI
 * Upgrade & Downgrade Modal Dialog Component
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Shield, Check, CreditCard, Tag, ArrowRight } from 'lucide-react';
import type { UpgradeDialogProps } from './billing.interface.js';
import type { BillingCycle, PaymentProvider } from './billing.types.js';

export const UpgradeDialog: React.FC<UpgradeDialogProps> = ({
  isOpen,
  onClose,
  targetPlan,
  currentSubscription,
  onConfirmUpgrade,
}) => {
  const [cycle, setCycle] = useState<BillingCycle>('yearly');
  const [provider, setProvider] = useState<PaymentProvider>('stripe');
  const [couponCode, setCouponCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !targetPlan) return null;

  const basePrice = cycle === 'yearly' ? targetPlan.yearlyPrice : targetPlan.monthlyPrice;
  const isDiscounted = couponCode.trim().toUpperCase() === 'WELCOME20';
  const discountAmount = isDiscounted ? basePrice * 0.2 : 0;
  const finalPrice = Math.max(0, basePrice - discountAmount);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirmUpgrade(targetPlan.id, cycle, provider, couponCode || undefined);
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
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title Header */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
              <Sparkles className="w-3.5 h-3.5" />
              Upgrade Plan
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Switch to {targetPlan.name}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Review subscription details and select your preferred payment gateway.
            </p>
          </div>

          {/* Billing Cycle Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Billing Interval
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`p-3 text-xs font-bold rounded-2xl border transition-all ${
                  cycle === 'monthly'
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Monthly (${targetPlan.monthlyPrice}/mo)
              </button>

              <button
                type="button"
                onClick={() => setCycle('yearly')}
                className={`p-3 text-xs font-bold rounded-2xl border transition-all relative ${
                  cycle === 'yearly'
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Yearly (${targetPlan.yearlyPrice}/mo)
                <span className="absolute -top-2 -right-1 px-1.5 py-0.5 text-[10px] bg-amber-400 text-slate-950 font-extrabold rounded-full">
                  -20%
                </span>
              </button>
            </div>
          </div>

          {/* Provider Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Payment Integration Gateway
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProvider('stripe')}
                className={`p-3.5 rounded-2xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  provider === 'stripe'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                Stripe Gateway
              </button>

              <button
                type="button"
                onClick={() => setProvider('razorpay')}
                className={`p-3.5 rounded-2xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  provider === 'razorpay'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <CreditCard className="w-4 h-4 text-purple-500" />
                Razorpay (UPI / Netbank)
              </button>
            </div>
          </div>

          {/* Optional Promo code input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Promo Code (Optional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. WELCOME20"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Base Price ({cycle})</span>
              <span>${basePrice.toFixed(2)} / mo</span>
            </div>

            {isDiscounted && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                <span>Promo Discount (WELCOME20)</span>
                <span>-${discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />

            <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-slate-100">
              <span>Total Charge Today</span>
              <span>${finalPrice.toFixed(2)} / mo</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-xs font-bold rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="flex-1 py-3 text-xs font-bold rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                'Processing...'
              ) : (
                <>
                  <span>Confirm Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
