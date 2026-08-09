import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Calendar } from 'lucide-react';
import type { UsageStatisticsProps } from './dashboard.interface.js';
import type { TimeRangeFilter, UsageStatPoint } from './dashboard.types.js';

export const UsageStatistics: React.FC<UsageStatisticsProps> = ({
  stats,
  isLoading,
  timeRange,
  onTimeRangeChange,
}) => {
  const [activeMetric, setActiveMetric] = useState<'files' | 'storage' | 'ai'>('files');
  const [hoveredPoint, setHoveredPoint] = useState<UsageStatPoint | null>(null);

  const getMetricValue = (point: UsageStatPoint) => {
    if (activeMetric === 'storage') return point.storageUsedMB;
    if (activeMetric === 'ai') return point.aiCredits;
    return point.filesProcessed;
  };

  const getMetricLabel = () => {
    if (activeMetric === 'storage') return 'Storage (MB)';
    if (activeMetric === 'ai') return 'AI Credits';
    return 'Files Processed';
  };

  const getMetricUnit = () => {
    if (activeMetric === 'storage') return 'MB';
    if (activeMetric === 'ai') return 'credits';
    return 'files';
  };

  const maxVal = Math.max(...stats.map(getMetricValue), 1);

  const totalFiles = stats.reduce((acc, p) => acc + p.filesProcessed, 0);
  const totalAi = stats.reduce((acc, p) => acc + p.aiCredits, 0);
  const totalStorage = stats.reduce((acc, p) => acc + p.storageUsedMB, 0);

  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-xl flex flex-col justify-between h-full">
      {/* Header with time range selector & metric toggles */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">Usage Statistics</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">Analytics breakdown for your account operations</p>
        </div>

        {/* Time range pill filter */}
        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
          {(['daily', 'weekly', 'monthly'] as TimeRangeFilter[]).map((range) => (
            <button
              key={range}
              onClick={() => onTimeRangeChange(range)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                timeRange === range
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Metric Selector Buttons */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <button
          onClick={() => setActiveMetric('files')}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeMetric === 'files'
              ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-400'
              : 'bg-slate-950/30 border-slate-800/60 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider">Files Processed</div>
          <div className="text-lg font-extrabold text-white mt-1">{totalFiles}</div>
        </button>

        <button
          onClick={() => setActiveMetric('storage')}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeMetric === 'storage'
              ? 'bg-purple-500/10 border-purple-500/40 text-purple-400'
              : 'bg-slate-950/30 border-slate-800/60 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider">Storage Volume</div>
          <div className="text-lg font-extrabold text-white mt-1">{totalStorage} MB</div>
        </button>

        <button
          onClick={() => setActiveMetric('ai')}
          className={`p-3 rounded-xl border text-left transition-all ${
            activeMetric === 'ai'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
              : 'bg-slate-950/30 border-slate-800/60 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider">AI Credits</div>
          <div className="text-lg font-extrabold text-white mt-1">{totalAi}</div>
        </button>
      </div>

      {/* Interactive Bar Chart */}
      {isLoading ? (
        <div className="h-64 w-full bg-slate-950/40 border border-slate-800 rounded-xl animate-pulse flex items-end justify-around p-6 gap-2">
          {[40, 70, 30, 85, 60, 95, 50].map((h, idx) => (
            <div key={idx} style={{ height: `${h}%` }} className="w-full bg-slate-800 rounded-t-lg" />
          ))}
        </div>
      ) : (
        <div className="relative">
          {/* Tooltip Overlay */}
          {hoveredPoint && (
            <div className="absolute top-0 right-0 bg-slate-950 border border-slate-700 px-3 py-1.5 rounded-lg shadow-xl text-xs z-10 animate-fadeIn">
              <span className="text-slate-400">{hoveredPoint.label}: </span>
              <span className="font-bold text-indigo-400">
                {getMetricValue(hoveredPoint)} {getMetricUnit()}
              </span>
            </div>
          )}

          <div className="h-60 w-full flex items-end justify-between gap-2.5 sm:gap-4 pt-8 pb-2 px-2 border-b border-slate-800">
            {stats.map((point: UsageStatPoint, idx: number) => {
              const val = getMetricValue(point);
              const heightPct = Math.max(10, Math.round((val / maxVal) * 100));

              return (
                <div
                  key={point.label + idx}
                  className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                  onMouseEnter={() => setHoveredPoint(point)}
                  onMouseLeave={() => setHoveredPoint(null)}
                >
                  <div className="w-full max-w-[40px] relative flex items-end justify-center h-full">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                      className={`w-full rounded-t-lg transition-all duration-200 group-hover:brightness-125 ${
                        activeMetric === 'storage'
                          ? 'bg-gradient-to-t from-purple-600 to-pink-500 shadow-lg shadow-purple-600/20'
                          : activeMetric === 'ai'
                          ? 'bg-gradient-to-t from-emerald-600 to-teal-400 shadow-lg shadow-emerald-600/20'
                          : 'bg-gradient-to-t from-indigo-600 to-purple-500 shadow-lg shadow-indigo-600/20'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 mt-2 group-hover:text-white transition-colors truncate">
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs text-slate-400 mt-4 pt-3 border-t border-slate-800/60">
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          Showing {timeRange} activity summary
        </span>
        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
          <TrendingUp className="w-3.5 h-3.5" />
          +14.2% overall growth
        </span>
      </div>
    </div>
  );
};

export default UsageStatistics;
