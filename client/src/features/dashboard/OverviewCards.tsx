import React from 'react';
import { motion } from 'framer-motion';
import { Files, HardDrive, Download, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';
import type { OverviewCardsProps } from './dashboard.interface.js';

export const OverviewCards: React.FC<OverviewCardsProps> = ({ overview, isLoading }) => {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  if (isLoading || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 animate-pulse flex flex-col justify-between h-36"
          >
            <div className="flex items-center justify-between">
              <div className="w-24 h-4 bg-slate-800 rounded" />
              <div className="w-10 h-10 bg-slate-800 rounded-xl" />
            </div>
            <div className="w-32 h-8 bg-slate-800 rounded mt-4" />
            <div className="w-20 h-3 bg-slate-800 rounded mt-2" />
          </div>
        ))}
      </div>
    );
  }

  const storagePercentage = Math.min(
    100,
    Math.round((overview.storageUsedBytes / overview.storageLimitBytes) * 100)
  );

  const aiCreditPercentage = Math.min(
    100,
    Math.round((overview.aiCreditsUsed / overview.aiCreditsLimit) * 100)
  );

  const cards = [
    {
      title: 'Files Processed',
      value: overview.filesProcessed.toLocaleString(),
      subtitle: `${overview.filesProcessedTrendPercentage >= 0 ? '+' : ''}${overview.filesProcessedTrendPercentage}% vs last week`,
      isPositive: overview.filesProcessedTrendPercentage >= 0,
      icon: Files,
      iconBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      gradient: 'from-indigo-500/5 to-transparent',
    },
    {
      title: 'Storage Used',
      value: formatBytes(overview.storageUsedBytes),
      subtitle: `of ${formatBytes(overview.storageLimitBytes)} (${storagePercentage}%)`,
      isStorage: true,
      progress: storagePercentage,
      icon: HardDrive,
      iconBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
      gradient: 'from-purple-500/5 to-transparent',
    },
    {
      title: 'Total Downloads',
      value: overview.downloadsCount.toLocaleString(),
      subtitle: `${overview.downloadsTrendPercentage >= 0 ? '+' : ''}${overview.downloadsTrendPercentage}% this month`,
      isPositive: overview.downloadsTrendPercentage >= 0,
      icon: Download,
      iconBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      gradient: 'from-blue-500/5 to-transparent',
    },
    {
      title: 'AI Credits (Monthly)',
      value: `${overview.aiCreditsUsed} / ${overview.aiCreditsLimit}`,
      subtitle: `${overview.aiCreditsLimit - overview.aiCreditsUsed} credits remaining`,
      isAi: true,
      progress: aiCreditPercentage,
      icon: Sparkles,
      iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      gradient: 'from-emerald-500/5 to-transparent',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {cards.map((card, idx) => {
        const IconComponent = card.icon;
        return (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.08 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-b ${card.gradient} bg-slate-900/70 border border-slate-800/80 p-5 shadow-lg shadow-black/20 backdrop-blur-xl group hover:border-slate-700/80 transition-all`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {card.title}
              </span>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center border ${card.iconBg} shadow-sm group-hover:scale-110 transition-transform duration-200`}
              >
                <IconComponent className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {card.value}
              </div>

              {card.isStorage || card.isAi ? (
                <div className="mt-3 space-y-1.5">
                  <div className="w-full bg-slate-800/90 rounded-full h-2 overflow-hidden border border-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${card.progress}%` }}
                      transition={{ duration: 0.8, delay: 0.2 + idx * 0.1 }}
                      className={`h-full rounded-full ${
                        card.isStorage
                          ? 'bg-gradient-to-r from-purple-500 to-indigo-500'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      }`}
                    />
                  </div>
                  <p className="text-xs font-medium text-slate-400">{card.subtitle}</p>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-1.5 text-xs font-medium">
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-semibold ${
                      card.isPositive
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {card.isPositive ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {card.subtitle.split(' ')[0]}
                  </span>
                  <span className="text-slate-400">
                    {card.subtitle.split(' ').slice(1).join(' ')}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default OverviewCards;
