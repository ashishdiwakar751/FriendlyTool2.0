/**
 * Admin Panel UI - DashboardWidgets Component
 * Stat Metric Cards with Trend Badges, Activity Feeds, Storage Quick Meters.
 * Phase 10.8 — Admin Panel UI
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  HardDrive,
  Wrench,
  Sparkles,
  ScanText,
  TrendingUp,
  TrendingDown,
  Activity,
  ShieldAlert,
} from 'lucide-react';
import type { MetricCardData, AdminAuditLog } from './admin.types.js';

interface MetricCardProps {
  data: MetricCardData;
}

export const MetricCard: React.FC<MetricCardProps> = ({ data }) => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'Users':
        return Users;
      case 'HardDrive':
        return HardDrive;
      case 'Wrench':
        return Wrench;
      case 'Sparkles':
        return Sparkles;
      case 'ScanText':
        return ScanText;
      default:
        return Activity;
    }
  };

  const IconComponent = getIcon(data.iconName);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 md:p-5 shadow-xl flex flex-col justify-between"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400">{data.title}</span>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg"
          style={{ backgroundColor: `${data.color}20`, color: data.color }}
        >
          <IconComponent className="w-5 h-5" />
        </div>
      </div>

      <div className="my-3">
        <div className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">{data.value}</div>
        {data.description && <div className="text-[11px] text-slate-500 mt-0.5">{data.description}</div>}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
        <span className="flex items-center gap-1 font-medium" style={{ color: data.trend === 'up' ? '#10b981' : '#f43f5e' }}>
          {data.trend === 'up' ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          {data.changePercent > 0 ? `+${data.changePercent}%` : `${data.changePercent}%`}
        </span>
        <span className="text-slate-500 text-[10px] uppercase font-bold">{data.timeframe}</span>
      </div>
    </motion.div>
  );
};

interface RecentActivityWidgetProps {
  logs: AdminAuditLog[];
  onViewAllLogs?: () => void;
}

export const RecentActivityWidget: React.FC<RecentActivityWidgetProps> = ({ logs, onViewAllLogs }) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-indigo-400" /> Recent System Audit Logs
        </h4>
        {onViewAllLogs && (
          <button onClick={onViewAllLogs} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium">
            View All
          </button>
        )}
      </div>

      <div className="py-3 space-y-3 flex-1 overflow-y-auto">
        {logs.slice(0, 5).map((log) => (
          <div key={log.id} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-slate-200">{log.action.replace('_', ' ').toUpperCase()}</div>
              <div className="text-[10px] text-slate-400">{log.actorEmail} • {log.ipAddress}</div>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                log.severity === 'security'
                  ? 'bg-rose-500/20 text-rose-400'
                  : log.severity === 'warn'
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-indigo-500/20 text-indigo-400'
              }`}
            >
              {log.severity}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
