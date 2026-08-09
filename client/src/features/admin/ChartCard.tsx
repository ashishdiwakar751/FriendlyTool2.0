/**
 * Admin Panel UI - ChartCard Component
 * Modern SVG + Recharts abstraction card for visualizations.
 * Tool Usage, Storage, User Growth, Processing Jobs, AI Usage, OCR Usage.
 * Phase 10.8 — Admin Panel UI
 */

import React from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Maximize2, Info } from 'lucide-react';

export interface ChartDataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  category?: string;
  [key: string]: unknown;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  type?: 'bar' | 'line' | 'area' | 'pie' | 'composed';
  data: ChartDataPoint[];
  dataKey?: string;
  secondaryDataKey?: string;
  height?: number;
  color?: string;
  secondaryColor?: string;
  actionButton?: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  type = 'bar',
  data,
  dataKey = 'value',
  secondaryDataKey,
  height = 240,
  color = '#6366f1',
  secondaryColor = '#a855f7',
  actionButton,
}) => {
  const maxValue = Math.max(...data.map((d) => Number(d[dataKey] || 0)), 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-2 border-b border-slate-800/80">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            {title}
          </h4>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {actionButton && <div>{actionButton}</div>}
      </div>

      {/* SVG Responsive Chart Visualizer */}
      <div style={{ height: `${height}px` }} className="w-full relative flex items-end gap-2 pt-6 pb-2 px-2 border-b border-slate-800/50">
        {data.map((pt, idx) => {
          const val = Number(pt[dataKey] || 0);
          const heightPct = Math.max((val / maxValue) * 100, 4);

          return (
            <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
              {/* Hover Tooltip */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-950 text-white text-[10px] font-semibold py-1 px-2 rounded-lg border border-slate-700 shadow-xl whitespace-nowrap z-20 pointer-events-none">
                {pt.label}: <span className="text-indigo-400 font-bold">{val.toLocaleString()}</span>
              </div>

              {/* Bar or Area Column */}
              <div className="w-full flex items-end justify-center h-full px-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${heightPct}%` }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  style={{ backgroundColor: color }}
                  className="w-full rounded-t-md opacity-85 group-hover:opacity-100 transition-all shadow-md"
                />
              </div>

              {/* X-Axis Label */}
              <span className="text-[10px] text-slate-400 truncate w-full text-center mt-2 group-hover:text-slate-200">
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer Legend */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: color }} />
          <span>{dataKey.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
        </div>
        <span>Total Items: {data.length}</span>
      </div>
    </motion.div>
  );
};
