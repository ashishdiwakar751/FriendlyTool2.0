import React from 'react';
import { CreditCard, Sparkles, Zap, Check, ArrowUpRight, Download, ShieldCheck, Clock } from 'lucide-react';
import type { BillingOverviewProps } from './profile.interface.js';

export const BillingOverview: React.FC<BillingOverviewProps> = ({
  billing,
  onUpgrade,
  isLoading: externalIsLoading,
}) => {
  const planName = billing?.currentPlan || 'Pro';
  const aiCreditsUsed = billing?.aiCreditsUsed ?? 420;
  const aiCreditsLimit = billing?.aiCreditsLimit ?? 1000;
  const aiPercentage = Math.round((aiCreditsUsed / aiCreditsLimit) * 100);

  const dailyUsed = billing?.dailyConversionsUsed ?? 48;
  const dailyLimit = billing?.dailyConversionsLimit ?? 200;
  const dailyPercentage = Math.round((dailyUsed / dailyLimit) * 100);

  return (
    <div className="space-y-6">
      {/* 1. Subscription Header Card */}
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-600/15 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md text-white border border-white/30 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Active Subscription
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight">
              {planName} Membership
            </h2>
            <p className="text-xs text-indigo-100 mt-1">
              {billing?.nextBillingDate
                ? `Next billing cycle renews on ${new Date(billing.nextBillingDate).toLocaleDateString()} for $${billing.amount}/mo`
                : '$19.99 / month billed monthly'}
            </p>
          </div>

          <button
            onClick={onUpgrade}
            className="px-6 py-3 rounded-2xl bg-white hover:bg-slate-100 text-indigo-700 font-bold text-xs shadow-lg transition-all flex items-center gap-2 shrink-0"
          >
            <span>Upgrade to Enterprise</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* Plan Limits Progress Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8 pt-6 border-t border-white/20 relative z-10">
          {/* AI Credits */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-300" />
                AI Generation Credits
              </span>
              <span>{aiCreditsUsed} / {aiCreditsLimit} Used</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
              <div
                className="bg-white h-2 rounded-full transition-all duration-500"
                style={{ width: `${aiPercentage}%` }}
              />
            </div>
          </div>

          {/* Daily Tool Conversions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-300" />
                Daily Tool Conversions
              </span>
              <span>{dailyUsed} / {dailyLimit} Used</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
              <div
                className="bg-amber-300 h-2 rounded-full transition-all duration-500"
                style={{ width: `${dailyPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Invoice & Billing History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-indigo-500" />
          Billing History & Invoices
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-3">Invoice ID</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {billing?.invoices?.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="py-4 font-mono font-semibold text-slate-900 dark:text-white">
                    {inv.id}
                  </td>
                  <td className="py-4 text-slate-500">
                    {new Date(inv.date).toLocaleDateString()}
                  </td>
                  <td className="py-4 font-bold text-slate-900 dark:text-white">
                    ${inv.amount.toFixed(2)}
                  </td>
                  <td className="py-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 capitalize">
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    <button className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-slate-700 dark:text-slate-300 hover:text-indigo-600 text-xs font-semibold transition-colors inline-flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" />
                      PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BillingOverview;
