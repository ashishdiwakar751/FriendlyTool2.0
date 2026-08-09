import React from 'react';
import { Search, X } from 'lucide-react';
import type { ToolSearchProps } from './image.interface.js';
import { appFoundationService } from '../../services/app.service.js';

export const ToolSearch: React.FC<ToolSearchProps> = ({
  value,
  onChange,
  onClear,
  placeholder = 'Search image tools...',
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  const handleClear = () => {
    onChange('');
    if (onClear) onClear();
  };

  return (
    <div className="relative flex items-center w-full">
      <div className="absolute left-3.5 pointer-events-none text-slate-400">
        <Search className="w-4 h-4 text-emerald-500" />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full pl-10 pr-9 py-2.5 rounded-xl text-xs font-medium border outline-none transition-all ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
            : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
        }`}
      />
      {value && (
        <button
          onClick={handleClear}
          className={`absolute right-3 p-1 rounded-lg transition-colors ${
            isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-600'
          }`}
          title="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export default ToolSearch;
