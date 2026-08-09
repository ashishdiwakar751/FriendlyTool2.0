/**
 * Admin Panel UI - System Status Card
 * Real-time system health, worker status, CPU/Memory meters, and service monitoring.
 * Phase 10.8 — Admin Panel UI
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Cpu,
  HardDrive,
  Database,
  Server,
  Zap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
} from 'lucide-react';
import type { SystemStatusSummary, ServiceStatusItem } from './admin.types.js';

interface SystemStatusCardProps {
  status: SystemStatusSummary | null;
  isLoading?: boolean;
}

export const SystemStatusCard: React.FC<SystemStatusCardProps> = ({ status, isLoading = false }) => {
  if (isLoading || !status) {
    return (
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 animate-pulse space-y-4">
        <div className="h-6 bg-slate-800 rounded w-1/3"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-20 bg-slate-800/60 rounded-xl"></div>
          <div className="h-20 bg-slate-800/60 rounded-xl"></div>
          <div className="h-20 bg-slate-800/60 rounded-xl"></div>
        </div>
      </div>
    );
  }

  const getStatusBadge = (svcStatus: ServiceStatusItem['status']) => {
    switch (svcStatus) {
      case 'operational':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Operational
          </span>
        );
      case 'degraded':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" /> Degraded
          </span>
        );
      case 'outage':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> Outage
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20">
            <Clock className="w-3 h-3" /> Maintenance
          </span>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400" /> System Health & Architecture
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Real-time status of microservices, worker nodes, and resource usage</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs text-slate-400">Active Workers</div>
            <div className="text-sm font-bold text-indigo-400">{status.activeWorkers} Nodes</div>
          </div>
        </div>
      </div>

      {/* Resource Meters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-5">
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="flex justify-between items-center text-xs mb-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" /> CPU Load
            </span>
            <span className="font-semibold text-white">{status.cpuUsagePercent}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                status.cpuUsagePercent > 80 ? 'bg-rose-500' : status.cpuUsagePercent > 60 ? 'bg-amber-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${status.cpuUsagePercent}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="flex justify-between items-center text-xs mb-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-purple-400" /> RAM Memory
            </span>
            <span className="font-semibold text-white">{status.memoryUsagePercent}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                status.memoryUsagePercent > 80 ? 'bg-rose-500' : 'bg-purple-500'
              }`}
              style={{ width: `${status.memoryUsagePercent}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="flex justify-between items-center text-xs mb-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" /> Storage Capacity
            </span>
            <span className="font-semibold text-white">{status.diskUsagePercent}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
              style={{ width: `${status.diskUsagePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Services Status Table Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {status.services.map((svc) => (
          <div
            key={svc.id}
            className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 hover:border-slate-700 transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-semibold text-white">{svc.name}</div>
              <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                <span>Latency: {svc.latencyMs}ms</span>
                <span>•</span>
                <span>Uptime: {svc.uptimePercentage}%</span>
              </div>
            </div>
            {getStatusBadge(svc.status)}
          </div>
        ))}
      </div>
    </motion.div>
  );
};
