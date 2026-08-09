/**
 * Phase 11.5 — Billing UI
 * Payment Methods Management Component
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard,
  Plus,
  Trash2,
  CheckCircle,
  Star,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import type { PaymentMethodsProps } from './billing.interface.js';
import type { PaymentProvider } from './billing.types.js';

export const PaymentMethods: React.FC<PaymentMethodsProps> = ({
  methods,
  onAddMethod,
  onDeleteMethod,
  onSetDefault,
  isLoading = false,
}) => {
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider>('stripe');

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-500" />
            Payment Methods
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Saved payment options for automatic subscription renewals and billing charges.
          </p>
        </div>

        {/* Add Method Trigger */}
        <div className="flex items-center gap-2">
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value as PaymentProvider)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            <option value="stripe">Stripe (Card)</option>
            <option value="razorpay">Razorpay (UPI / Netbanking)</option>
          </select>

          <button
            onClick={() => onAddMethod(selectedProvider)}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all active:scale-95 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Method
          </button>
        </div>
      </div>

      {/* Methods List */}
      {methods.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/40 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-6">
          <CreditCard className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h4 className="text-base font-semibold text-slate-700 dark:text-slate-300">
            No payment methods saved yet
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
            Add a Stripe card or Razorpay UPI account to ensure uninterrupted service renewals.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {methods.map((method) => {
            return (
              <motion.div
                key={method.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between space-y-4 ${
                  method.isDefault
                    ? 'bg-gradient-to-br from-indigo-50/80 to-purple-50/40 dark:from-indigo-950/40 dark:to-slate-900 border-indigo-400 dark:border-indigo-700 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                      {method.type === 'upi' ? (
                        <Globe className="w-6 h-6 text-purple-600" />
                      ) : (
                        <CreditCard className="w-6 h-6 text-indigo-600" />
                      )}
                    </div>

                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        {method.type === 'upi' ? (
                          <span>UPI: {method.upiId}</span>
                        ) : (
                          <span>{method.cardBrand || 'Card'} ending in •••• {method.last4}</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        Provider: {method.provider} {method.expMonth ? `• Exp ${method.expMonth}/${method.expYear}` : ''}
                      </div>
                    </div>
                  </div>

                  {method.isDefault ? (
                    <span className="px-2.5 py-1 text-xs font-extrabold bg-indigo-600 text-white rounded-full flex items-center gap-1 shadow-sm">
                      <Star className="w-3 h-3 fill-current" />
                      Default
                    </span>
                  ) : (
                    <button
                      onClick={() => onSetDefault(method.id)}
                      disabled={isLoading}
                      className="px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      Make Default
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800 text-xs">
                  <span className="text-slate-400 dark:text-slate-500">
                    Added {new Date(method.createdAt).toLocaleDateString()}
                  </span>

                  <button
                    onClick={() => onDeleteMethod(method.id)}
                    disabled={method.isDefault || isLoading}
                    title={method.isDefault ? 'Cannot delete default payment method' : 'Delete payment method'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      method.isDefault
                        ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                        : 'text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
