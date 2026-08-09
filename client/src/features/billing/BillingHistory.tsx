/**
 * Phase 11.5 — Billing UI
 * Billing Activity History & Audit Log Component
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, ArrowUpRight, ArrowDownRight, RefreshCw, Tag, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { BillingHistoryProps } from './billing.interface.js';
import type { BillingHistoryEventType } from './billing.types.js';

export const BillingHistory: React.FC<BillingHistoryProps> = ({
  history,
  isLoading = false,
}) => {
  const [filterType, setFilterType] = useState<string>('all');

  const filteredHistory = history.filter((item) => {
    if (filterType === 'all') return true;
    if (filterType === 'upgrades') return item.type === 'upgrade' || item.type === 'downgrade';
    if (filterType === 'payments') return item.type === 'payment_success' || item.type === 'payment_failed';
    if (filterType === 'coupons') return item.type === 'coupon_applied';
    return true;
  });

  const getEventIcon = (type: BillingHistoryEventType) => {
    switch (type) {
      case 'upgrade':
        return <ArrowUpRight className="w-4 h-4 text-emerald-500" />;
      case 'downgrade':
        return <ArrowDownRight className="w-4 h-4 text-amber-500" />;
      case 'payment_success':
        return <CheckCircle2 className="w-4 h-4 text-indigo-500" />;
      case 'coupon_applied':
        return <Tag className="w-4 h-4 text-purple-500" />;
      case 'cancellation':
        return <ShieldAlert className="w-4 h-4 text-rose-500" />;
      default:
        return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-500" />
            Billing Event Audit Trail
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Immutable log of all billing transactions, plan adjustments, and coupon redemptions.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
          {['all', 'upgrades', 'payments', 'coupons'].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filterType === type
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
        {filteredHistory.length === 0 ? (
          <div className="py-8 text-slate-400 text-xs">No billing events recorded for this filter.</div>
        ) : (
          filteredHistory.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.05 }}
              className="relative flex items-start gap-4"
            >
              {/* Bullet icon */}
              <div className="absolute -left-6 top-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full shadow-sm">
                {getEventIcon(item.type)}
              </div>

              <div className="flex-1 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.description}
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {new Date(item.timestamp).toLocaleString()}
                  </div>
                </div>

                {item.amount !== undefined && (
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    ${item.amount.toFixed(2)} {item.currency || 'USD'}
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};
