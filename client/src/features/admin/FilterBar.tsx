/**
 * Admin Panel UI - FilterBar Component
 * Search inputs, dropdown select filters, date pickers, reset filters.
 * Phase 10.8 — Admin Panel UI
 */

import React from 'react';
import { Search, Filter, RotateCcw, Calendar } from 'lucide-react';

export interface FilterOption {
  key: string;
  label: string;
  options: { label: string; value: string }[];
  value: string;
}

interface FilterBarProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  filters?: FilterOption[];
  onFilterChange?: (key: string, value: string) => void;
  onResetFilters?: () => void;
  dateRange?: { start: string; end: string };
  onDateRangeChange?: (range: { start: string; end: string }) => void;
  rightAction?: React.ReactNode;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters = [],
  onFilterChange,
  onResetFilters,
  dateRange,
  onDateRangeChange,
  rightAction,
}) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 md:p-4 shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-slate-200">
      {/* Search & Filter Dropdowns */}
      <div className="flex flex-wrap items-center gap-3 flex-1">
        {/* Search Input */}
        {onSearchChange && (
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>
        )}

        {/* Custom Dropdown Filters */}
        {filters.map((f) => (
          <div key={f.key} className="flex items-center gap-1.5">
            <select
              value={f.value}
              onChange={(e) => onFilterChange && onFilterChange(f.key, e.target.value)}
              className="bg-slate-950/80 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-1.5 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
            >
              <option value="all">All {f.label}s</option>
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}

        {/* Date Filter */}
        {dateRange && onDateRangeChange && (
          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => onDateRangeChange({ ...dateRange, start: e.target.value })}
              className="bg-transparent border-none text-slate-300 focus:outline-none text-[11px]"
            />
            <span className="text-slate-600">to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => onDateRangeChange({ ...dateRange, end: e.target.value })}
              className="bg-transparent border-none text-slate-300 focus:outline-none text-[11px]"
            />
          </div>
        )}

        {/* Reset Button */}
        {onResetFilters && (
          <button
            onClick={onResetFilters}
            className="p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs"
            title="Reset Filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
      </div>

      {/* Optional Right Actions (e.g. Export button, Add User button) */}
      {rightAction && <div className="flex items-center gap-2 shrink-0">{rightAction}</div>}
    </div>
  );
};
