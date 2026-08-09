/**
 * Phase 11.5 — Billing UI
 * Plans Comparison & Pricing Section Component
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, Zap, Shield, HelpCircle, ArrowRight } from 'lucide-react';
import type { PlansSectionProps } from './billing.interface.js';
import type { PlanTier } from './billing.types.js';

export const PlansSection: React.FC<PlansSectionProps> = ({
  plans,
  currentPlanId,
  billingCycle,
  onToggleBillingCycle,
  onSelectPlan,
  isLoading = false,
}) => {
  return (
    <div className="space-y-8">
      {/* Header & Monthly/Yearly Toggle */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Flexible Plans for Every Workspace
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
          Choose the ideal scale for your project. Upgrade, downgrade, or cancel anytime with prorated billing.
        </p>

        {/* Toggle Pill */}
        <div className="inline-flex items-center gap-3 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700 shadow-inner">
          <button
            onClick={() => onToggleBillingCycle('monthly')}
            className={`px-5 py-2 text-sm font-semibold rounded-full transition-all duration-200 ${
              billingCycle === 'monthly'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Monthly Billing
          </button>
          <button
            onClick={() => onToggleBillingCycle('yearly')}
            className={`px-5 py-2 text-sm font-semibold rounded-full transition-all duration-200 flex items-center gap-2 ${
              billingCycle === 'yearly'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Annual Billing
            <span className="px-2 py-0.5 text-xs font-extrabold bg-amber-400 text-slate-950 rounded-full">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan, idx) => {
          const isCurrent = plan.id === currentPlanId;
          const isPopular = plan.isPopular;
          const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.08 }}
              className={`relative flex flex-col justify-between rounded-3xl p-6 transition-all duration-300 ${
                isPopular
                  ? 'bg-gradient-to-b from-indigo-50/80 via-white to-purple-50/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-purple-950/30 border-2 border-indigo-500 shadow-2xl scale-[1.02]'
                  : 'bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-lg hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
            >
              {/* Popular Badge */}
              {isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold px-4 py-1 rounded-full uppercase tracking-wider shadow-md flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Most Popular
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {plan.name}
                  </h3>
                  {isCurrent && (
                    <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-300 dark:border-emerald-800">
                      Current
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 min-h-[36px]">
                  {plan.description}
                </p>

                {/* Price tag */}
                <div className="pt-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                      ${price}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      / month
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {billingCycle === 'yearly' ? 'Billed annually' : 'Billed monthly'}
                  </div>
                </div>

                <div className="w-full h-px bg-slate-200 dark:bg-slate-800 my-4" />

                {/* Features List */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Included Features
                  </div>
                  {plan.features.map((feature, fIdx) => (
                    <div key={fIdx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <div className="p-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-6">
                <button
                  onClick={() => onSelectPlan(plan)}
                  disabled={isCurrent || isLoading}
                  className={`w-full py-3 px-4 rounded-2xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200 dark:border-slate-700'
                      : isPopular
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg hover:shadow-indigo-500/25 active:scale-95'
                      : 'bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 shadow-md active:scale-95'
                  }`}
                >
                  {isCurrent ? (
                    'Current Active Plan'
                  ) : (
                    <>
                      <span>Select {plan.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
