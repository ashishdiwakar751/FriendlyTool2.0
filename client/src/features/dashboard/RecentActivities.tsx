import React from 'react';
import { motion } from 'framer-motion';
import { Activity, CheckCircle2, AlertTriangle, Info, XCircle, ArrowUpRight, Sparkles, FileArchive, ScanText, Merge, ShieldCheck } from 'lucide-react';
import type { RecentActivitiesProps } from './dashboard.interface.js';
import type { RecentActivityItem } from './dashboard.types.js';

export const RecentActivities: React.FC<RecentActivitiesProps> = ({
  activities,
  isLoading,
  onViewAllActivities,
  searchKeyword = '',
}) => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'FileArchive':
        return FileArchive;
      case 'ScanText':
        return ScanText;
      case 'Sparkles':
        return Sparkles;
      case 'Merge':
        return Merge;
      case 'ShieldCheck':
        return ShieldCheck;
      default:
        return Activity;
    }
  };

  const getStatusColor = (status: RecentActivityItem['status']) => {
    switch (status) {
      case 'success':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'warning':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'error':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default:
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    }
  };

  const getStatusBadge = (status: RecentActivityItem['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'warning':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />;
      case 'error':
        return <XCircle className="w-3.5 h-3.5 text-rose-400" />;
      default:
        return <Info className="w-3.5 h-3.5 text-blue-400" />;
    }
  };

  const getRelativeTime = (isoString: string): string => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const mins = Math.floor(diffMs / (1000 * 60));
      if (mins < 1) return 'Just now';
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    } catch {
      return isoString;
    }
  };

  const filteredActivities = searchKeyword
    ? activities.filter(
        (a) =>
          a.action.toLowerCase().includes(searchKeyword.toLowerCase()) ||
          a.details.toLowerCase().includes(searchKeyword.toLowerCase())
      )
    : activities;

  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-xl flex flex-col h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Recent Activity</h2>
          <p className="text-xs text-slate-400 mt-0.5">Audit log of your account operations</p>
        </div>
        {onViewAllActivities && (
          <button
            onClick={onViewAllActivities}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
          >
            View Log <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/40 border border-slate-800/50 animate-pulse">
              <div className="w-9 h-9 bg-slate-800 rounded-lg" />
              <div className="space-y-2 flex-1">
                <div className="w-40 h-4 bg-slate-800 rounded" />
                <div className="w-64 h-3 bg-slate-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center text-slate-500 mb-3">
            <Activity className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-300">No activity recorded</p>
          <p className="text-xs text-slate-400 mt-1">
            {searchKeyword ? `No events matching "${searchKeyword}"` : 'Recent events will show up here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto max-h-[380px] pr-1 scrollbar-thin">
          {filteredActivities.map((act: RecentActivityItem, idx: number) => {
            const IconComponent = getIcon(act.iconName);
            const statusStyle = getStatusColor(act.status);

            return (
              <motion.div
                key={act.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.04 }}
                className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/40 border border-slate-800/60 hover:border-slate-700/80 transition-all"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 mt-0.5 ${statusStyle}`}
                >
                  <IconComponent className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white tracking-tight truncate">
                      {act.action}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {getRelativeTime(act.timestamp)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                    {act.details}
                  </p>
                </div>

                <div className="mt-1 shrink-0">{getStatusBadge(act.status)}</div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RecentActivities;
