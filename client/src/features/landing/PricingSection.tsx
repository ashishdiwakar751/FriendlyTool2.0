import React from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles } from 'lucide-react';
import type { PricingSectionProps } from './landing.interface.js';

export const PricingSection: React.FC<PricingSectionProps> = ({
  tiers,
  isYearly,
  onToggleBilling,
}) => {
  return (
    <section id="pricing" className="py-24 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            Flexible & Transparent Plans
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Simple Pricing for Individuals & Teams
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
            Start completely free. Upgrade anytime to unlock unlimited AI processing speed and team features.
          </p>

          {/* Billing Toggle */}
          <div className="pt-4 flex items-center justify-center gap-4">
            <span
              className={`text-sm font-medium ${
                !isYearly ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500'
              }`}
            >
              Monthly Billing
            </span>

            <button
              onClick={onToggleBilling}
              type="button"
              aria-label="Toggle Monthly or Yearly Billing"
              className="relative w-14 h-8 rounded-full bg-indigo-600 p-1 transition-colors duration-200 focus:outline-none"
            >
              <motion.div
                animate={{ x: isYearly ? 24 : 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="w-6 h-6 rounded-full bg-white shadow-md"
              />
            </button>

            <div className="flex items-center gap-1.5">
              <span
                className={`text-sm font-medium ${
                  isYearly ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500'
                }`}
              >
                Yearly Billing
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                Save 20%
              </span>
            </div>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 items-stretch">
          {tiers.map((tier) => {
            const price = isYearly ? tier.priceYearly : tier.priceMonthly;

            return (
              <motion.div
                key={tier.id}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.2 }}
                className={`relative rounded-3xl p-7 flex flex-col justify-between transition-all duration-300 ${
                  tier.popular
                    ? 'bg-slate-900 text-white dark:bg-slate-900 border-2 border-indigo-500 shadow-2xl shadow-indigo-500/20'
                    : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-md'
                }`}
              >
                {tier.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-md flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Most Popular
                  </div>
                )}

                <div>
                  <h3 className="text-xl font-bold mb-1">{tier.name}</h3>
                  <p className={`text-xs mb-6 ${tier.popular ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {tier.tagline}
                  </p>

                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-4xl font-extrabold tracking-tight">${price}</span>
                    <span className={`text-xs ${tier.popular ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
                      / month {isYearly && price > 0 ? '(billed annually)' : ''}
                    </span>
                  </div>

                  <p className={`text-xs leading-relaxed mb-6 pb-6 border-b ${
                    tier.popular ? 'border-slate-800 text-slate-300' : 'border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                    {tier.description}
                  </p>

                  {/* Feature Checklist */}
                  <ul className="space-y-3 mb-8">
                    {tier.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs font-medium">
                        <Check className={`w-4 h-4 mt-0.5 shrink-0 ${tier.popular ? 'text-indigo-400' : 'text-indigo-600 dark:text-indigo-400'}`} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-200 shadow-md focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                    tier.popular
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white shadow-indigo-500/25'
                      : tier.buttonVariant === 'primary'
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      : tier.buttonVariant === 'secondary'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tier.buttonText}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
