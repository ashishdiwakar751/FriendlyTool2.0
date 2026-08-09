/**
 * Phase 11.5 — Billing UI
 * Current Active Plan Card Component
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Calendar,
  Zap,
  Sparkles,
  RefreshCw,
  Tag,
  AlertTriangle,
  ArrowUpRight,
  XCircle,
} from 'lucide-react';
import type { CurrentPlanCardProps } from './billing.interface.js';

export const CurrentPlanCard: React.FC<CurrentPlanCardProps> = ({
  subscription,
  onOpenUpgrade,
  onOpenCancel,
  onResumeSubscription,
  onOpenCoupon,
  isLoading = false,
}) => {
  const isCanceledPending = subscription.cancelAtPeriodEnd;
  const isGracePeriod = subscription.status === 'grace_period' || subscription.status === 'past_due';
  const isTrial = subscription.status === 'trialing';

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-2xl border border-indigo-500/20">
      {/* Decorative Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        {/* Active Plan Metadata */}
        <div className="space-y-4 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-indigo-500/20 border border-indigo-400/30 rounded-full text-indigo-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-indigo-400" />
              Current Plan
            </span>

            {isTrial && (
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-amber-500/20 border border-amber-400/30 rounded-full text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Trial Active
              </span>
            )}

            {isGracePeriod && (
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-rose-500/20 border border-rose-400/30 rounded-full text-rose-300 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Grace Period / Past Due
              </span>
            )}

            {isCanceledPending && (
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-orange-500/20 border border-orange-400/30 rounded-full text-orange-300">
                Cancels on {subscription.nextBillingDate}
              </span>
            )}
          </div>

          <div>
            <h2 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
              {subscription.planName}
              <span className="text-sm font-semibold px-3 py-1 rounded-xl bg-white/10 text-white/90 border border-white/15">
                ${subscription.amount} / {subscription.billingCycle}
              </span>
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Provider: <span className="capitalize font-semibold text-white">{subscription.provider}</span> • Standard Automatic Renewal
            </p>
          </div>

          {/* Dates & Billing Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 p-3.5 rounded-2xl">
              <Calendar className="w-5 h-5 text-indigo-400" />
              <div>
                <div className="text-xs text-slate-400">Next Billing Date</div>
                <div className="text-sm font-semibold text-white">{subscription.nextBillingDate}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/5 border border-white/10 p-3.5 rounded-2xl">
              <RefreshCw className="w-5 h-5 text-purple-400" />
              <div>
                <div className="text-xs text-slate-400">Renewal Status</div>
                <div className="text-sm font-semibold text-white">
                  {isCanceledPending ? 'Cancels at Period End' : 'Auto-Renews'}
                </div>
              </div>
            </div>
          </div>

          {/* Applied Coupon Info if present */}
          {subscription.appliedCoupon && (
            <div className="flex items-center gap-2 text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-xl">
              <Tag className="w-4 h-4 text-amber-400" />
              <span>Applied Promo Code: <strong>{subscription.appliedCoupon.code}</strong> ({subscription.appliedCoupon.discountDisplay})</span>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full sm:w-auto min-w-[200px]">
          <button
            onClick={onOpenUpgrade}
            disabled={isLoading}
            className="w-full py-3 px-5 rounded-2xl font-bold text-sm bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white shadow-xl hover:shadow-indigo-500/30 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Upgrade / Change Plan
          </button>

          <button
            onClick={onOpenCoupon}
            disabled={isLoading}
            className="w-full py-3 px-5 rounded-2xl font-semibold text-sm bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Tag className="w-4 h-4 text-amber-400" />
            Apply Promo Coupon
          </button>

          {isCanceledPending ? (
            <button
              onClick={onResumeSubscription}
              disabled={isLoading}
              className="w-full py-3 px-5 rounded-2xl font-semibold text-sm bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4 text-emerald-400" />
              Resume Subscription
            </button>
          ) : (
            <button
              onClick={onOpenCancel}
              disabled={isLoading}
              className="w-full py-3 px-5 rounded-2xl font-semibold text-sm bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <XCircle className="w-4 h-4 text-rose-400" />
              Cancel Subscription
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
