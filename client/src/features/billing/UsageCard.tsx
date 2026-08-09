/**
 * Phase 11.5 — Billing UI
 * Usage Statistics & Resource Consumption Component
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Activity, HardDrive, FileText, Sparkles, Zap, AlertCircle, ArrowUpRight } from 'lucide-react';
import type { UsageCardProps } from './billing.interface.js';

export const UsageCard: React.FC<UsageCardProps> = ({
  usage,
  planId,
  onUpgradePrompt,
  isLoading = false,
}) => {
  // Format percentage helper
  const calcPercent = (used: number, total: number) => {
    if (!total || total === 0) return 0;
    return Math.min(100, Math.round((used / total) * 100));
  };

  const storageGBUsed = (usage.storageMBUsed / 1024).toFixed(1);
  const storageGBTotal = (usage.storageMBTotal / 1024).toFixed(0);
  const storagePercent = calcPercent(usage.storageMBUsed, usage.storageMBTotal);

  const ocrPercent = calcPercent(usage.ocrPagesUsed, usage.ocrPagesTotal);
  const pdfPercent = calcPercent(usage.pdfConversionsUsed, usage.pdfConversionsTotal);
  const aiTokensPercent = calcPercent(usage.aiTokensUsed, usage.aiTokensTotal);

  const getBarColor = (percent: number) => {
    if (percent >= 90) return 'bg-rose-500';
    if (percent >= 75) return 'bg-amber-500';
    return 'bg-indigo-600';
  };

  const metrics = [
    {
      label: 'Secure Cloud Storage',
      icon: HardDrive,
      usedText: `${storageGBUsed} GB`,
      totalText: `${storageGBTotal} GB`,
      percent: storagePercent,
      subtext: 'Includes uploaded documents, OCR caches & workspace files',
    },
    {
      label: 'OCR Page Scanning',
      icon: FileText,
      usedText: `${usage.ocrPagesUsed.toLocaleString()} pages`,
      totalText: `${usage.ocrPagesTotal.toLocaleString()} pages`,
      percent: ocrPercent,
      subtext: 'High-accuracy Tesseract & Vision OCR engine pages processed',
    },
    {
      label: 'PDF Tool Conversions',
      icon: Zap,
      usedText: `${usage.pdfConversionsUsed.toLocaleString()} ops`,
      totalText: `${usage.pdfConversionsTotal.toLocaleString()} ops`,
      percent: pdfPercent,
      subtext: 'PDF merges, splits, watermarks & compressions performed',
    },
    {
      label: 'Gemini AI Tokens',
      icon: Sparkles,
      usedText: `${(usage.aiTokensUsed / 1000).toFixed(0)}k tokens`,
      totalText: `${(usage.aiTokensTotal / 1000).toFixed(0)}k tokens`,
      percent: aiTokensPercent,
      subtext: 'AI chat context, summarization & semantic query usage',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-500" />
            Resource Usage & Quotas
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Real-time tracking of current billing period consumption. Quotas reset on {new Date(usage.lastResetDate).toLocaleDateString()}.
          </p>
        </div>

        {onUpgradePrompt && (
          <button
            onClick={onUpgradePrompt}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 transition-all flex items-center gap-1.5"
          >
            <span>Increase Quotas</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          const isHigh = m.percent >= 85;

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.08 }}
              className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {m.label}
                    </h4>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {m.subtext}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {m.percent}%
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {m.usedText} / {m.totalText}
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${m.percent}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${getBarColor(m.percent)}`}
                />
              </div>

              {/* High usage warning */}
              {isHigh && (
                <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 pt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Approaching plan quota limit. Consider upgrading.</span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
