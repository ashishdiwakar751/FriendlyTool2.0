import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HardDrive, PieChart, Sparkles, Check } from 'lucide-react';
import type { StorageWidgetProps } from './dashboard.interface.js';
import type { StorageBreakdownItem } from './dashboard.types.js';

export const StorageWidget: React.FC<StorageWidgetProps> = ({
  breakdown,
  usedBytes,
  limitBytes,
  isLoading,
}) => {
  const navigate = useNavigate();
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const percentageUsed = Math.min(100, Math.round((usedBytes / limitBytes) * 100));

  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-xl flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
              <HardDrive className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">Storage Overview</h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
            {percentageUsed}% Used
          </span>
        </div>

        {/* Capacity Summary */}
        <div className="bg-slate-950/50 rounded-xl p-4 border border-slate-800/80 mb-5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400 font-medium">Used Space</span>
            <span className="text-sm font-bold text-white">
              {formatBytes(usedBytes)} <span className="text-xs text-slate-400 font-normal">/ {formatBytes(limitBytes)}</span>
            </span>
          </div>

          {/* Segmented Progress Bar */}
          <div className="w-full bg-slate-900 rounded-full h-3 flex overflow-hidden border border-slate-800 mt-2.5">
            {breakdown.map((item: StorageBreakdownItem, idx: number) => (
              <motion.div
                key={item.category}
                initial={{ width: 0 }}
                animate={{ width: `${item.percentage}%` }}
                transition={{ duration: 0.6, delay: idx * 0.08 }}
                style={{ backgroundColor: item.color }}
                className="h-full relative group"
                title={`${item.category}: ${formatBytes(item.bytesUsed)} (${item.percentage}%)`}
              />
            ))}
          </div>
        </div>

        {/* Category Breakdown Table / List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 bg-slate-800/50 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {breakdown.map((item: StorageBreakdownItem) => (
              <div
                key={item.category}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/30 border border-slate-800/40 hover:border-slate-700/60 transition-all text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-semibold text-slate-200">{item.category} Files</span>
                  <span className="text-slate-400 text-[11px]">({item.fileCount} items)</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-slate-400 font-medium">{item.percentage}%</span>
                  <span className="font-bold text-white">{formatBytes(item.bytesUsed)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Storage Health Badge */}
      <div className="mt-5 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
          <Check className="w-4 h-4" /> Healthy Capacity
        </span>
        <button
          onClick={() => navigate('/dashboard/storage')}
          className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
          aria-label="Manage storage"
        >
          Manage Storage
        </button>
      </div>
    </div>
  );
};

export default StorageWidget;
