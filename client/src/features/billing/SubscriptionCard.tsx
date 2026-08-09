/**
 * Phase 11.5 — Billing UI
 * Subscription Details & Settings Card Component
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  Shield,
  Zap,
  RotateCcw,
} from 'lucide-react';
import type { SubscriptionCardProps } from './billing.interface.js';

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  subscription,
  onToggleAutoRenew,
  isLoading = false,
}) => {
  const isGracePeriod = subscription.status === 'grace_period' || subscription.status === 'past_due';
  const isTrial = subscription.status === 'trialing';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-2xl">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Subscription Engine Status
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unified engine integration (Stripe & Razorpay)
            </p>
          </div>
        </div>

        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 uppercase">
          ID: {subscription.id}
        </span>
      </div>

      {/* Trial or Grace Period Alerts */}
      {isTrial && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl flex items-start gap-3 text-amber-800 dark:text-amber-300">
          <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <div className="text-xs sm:text-sm">
            <strong className="font-semibold block">Free Trial Active</strong>
            Your trial expires on {subscription.trialEnd || subscription.nextBillingDate}. You won't be billed until the trial completes.
          </div>
        </div>
      )}

      {isGracePeriod && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-2xl flex items-start gap-3 text-rose-800 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 mt-0.5 flex-shrink-0" />
          <div className="text-xs sm:text-sm">
            <strong className="font-semibold block">Payment Action Required (Grace Period)</strong>
            Your last payment attempt failed. Your account is in a grace period ending on {subscription.gracePeriodEnd || '7 days'}. Update payment method to prevent service interruption.
          </div>
        </div>
      )}

      {/* Grid Specs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Payment Gateway</div>
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase mt-1 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-indigo-500" />
            {subscription.provider} Integration
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Billing Interval</div>
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 capitalize mt-1">
            {subscription.billingCycle} (${subscription.amount} {subscription.currency})
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/60 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Auto-Renewal</div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {subscription.autoRenew ? 'Enabled' : 'Disabled'}
            </span>
            {onToggleAutoRenew && (
              <button
                onClick={() => onToggleAutoRenew(!subscription.autoRenew)}
                disabled={isLoading}
                className={`w-10 h-6 rounded-full transition-colors relative p-0.5 ${
                  subscription.autoRenew ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    subscription.autoRenew ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
