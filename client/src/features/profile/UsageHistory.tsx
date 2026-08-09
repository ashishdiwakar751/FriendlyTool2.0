import React, { useState, useEffect } from 'react';
import { Activity, Search, Filter, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import type { UsageHistoryProps } from './profile.interface.js';
import type { UsageHistoryItem } from './profile.types.js';
import { profileService } from './profile.service.js';

export const UsageHistory: React.FC<UsageHistoryProps> = ({
  onFetchHistory,
  isLoading: externalIsLoading,
}) => {
  const [items, setItems] = useState<UsageHistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (onFetchHistory) {
        const res = await onFetchHistory({ search, category });
        setItems(res.items);
      } else {
        const res = await profileService.getUsageHistory({ search, category });
        setItems(res.items);
      }
    } catch {
      // Handled
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, category]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-500" />
          Tool Usage & Execution Audit Log
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review recent tool usage, processing durations, and system execution history.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tool name or action..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Tool Categories</option>
            <option value="pdf">PDF Tools</option>
            <option value="image">Image Tools</option>
            <option value="ocr">OCR Extractor</option>
            <option value="ai">AI Engine</option>
          </select>
        </div>
      </div>

      {/* Log Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Tool Name</th>
              <th className="pb-3">Action Description</th>
              <th className="pb-3">Status</th>
              <th className="pb-3">Duration</th>
              <th className="pb-3">Timestamp</th>
              <th className="pb-3">Device / IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                <td className="py-4 font-semibold text-slate-900 dark:text-white">
                  {item.toolName}
                </td>
                <td className="py-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                  {item.action}
                </td>
                <td className="py-4">
                  {item.status === 'success' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-md">
                      <CheckCircle2 className="w-3 h-3" /> Success
                    </span>
                  )}
                  {item.status === 'error' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950 px-2 py-0.5 rounded-md">
                      <XCircle className="w-3 h-3" /> Error
                    </span>
                  )}
                </td>
                <td className="py-4 text-slate-500 font-mono">
                  {item.executionTimeMs ? `${item.executionTimeMs} ms` : '—'}
                </td>
                <td className="py-4 text-slate-500">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </td>
                <td className="py-4 text-slate-400">
                  {item.device}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsageHistory;
