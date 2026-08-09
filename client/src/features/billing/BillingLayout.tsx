/**
 * Phase 11.5 — Billing UI
 * Billing Layout Component
 * Glassmorphic container layout with tabbed navigation and header metrics
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard,
  Package,
  Activity,
  FileText,
  Clock,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { BillingLayoutProps } from './billing.interface.js';
import type { BillingTab } from './billing.types.js';

export const BillingLayout: React.FC<BillingLayoutProps> = ({
  children,
  activeTab,
  onSelectTab,
  subscription,
  isLoading = false,
}) => {
  const navTabs: { id: BillingTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: Package },
    { id: 'plans', label: 'Plans & Pricing', icon: Zap },
    { id: 'usage', label: 'Usage Metrics', icon: Activity },
    { id: 'payment-methods', label: 'Payment Methods', icon: CreditCard },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'history', label: 'Billing History', icon: Clock },
  ];

  return (
    <div className="w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-6 lg:p-8 font-sans transition-colors duration-300">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Header Hero Banner */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6 sm:p-8 text-white shadow-2xl"
        >
          {/* Subtle Background Glow Spheres */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-black/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-white/20 backdrop-blur-md rounded-full text-white/90 border border-white/20">
                  Phase 11.5 Billing Engine
                </span>
                {subscription?.appliedCoupon && (
                  <span className="px-3 py-1 text-xs font-bold bg-amber-400 text-slate-950 rounded-full flex items-center gap-1 shadow-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    {subscription.appliedCoupon.discountDisplay} Active
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Billing & Subscription Management
              </h1>
              <p className="text-sm sm:text-base text-white/80 max-w-2xl">
                Manage your subscription plans, payment providers (Stripe & Razorpay), invoice histories, quota limits, and usage analytics in one place.
              </p>
            </div>

            {/* Quick Status Pill */}
            {subscription && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-white/10 dark:bg-black/20 backdrop-blur-xl border border-white/20 p-4 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-white/20 rounded-xl">
                    <ShieldCheck className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-xs text-white/70 font-medium">Active Subscription</div>
                    <div className="text-lg font-bold text-white flex items-center gap-2">
                      {subscription.planName}
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 uppercase">
                        {subscription.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:block w-px h-10 bg-white/20" />

                <div className="text-right sm:text-left">
                  <div className="text-xs text-white/70">Next Billing Date</div>
                  <div className="text-sm font-semibold text-white">
                    {subscription.nextBillingDate}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center overflow-x-auto scrollbar-none pb-2 gap-2 border-b border-slate-200 dark:border-slate-800">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                disabled={isLoading}
                className={`relative flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeTabGlow"
                    className="absolute inset-0 rounded-2xl border-2 border-indigo-500/30 dark:border-indigo-400/30 pointer-events-none"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Main Glassmorphism Content Box */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-3xl shadow-xl p-4 sm:p-6 lg:p-8"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
};
