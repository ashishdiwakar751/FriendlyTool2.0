import React from 'react';
import { LayoutGrid, List } from 'lucide-react';
import type { ImageToolbarProps } from './image.interface.js';
import ToolSearch from './ToolSearch.js';
import { appFoundationService } from '../../services/app.service.js';

export const ImageToolbar: React.FC<ImageToolbarProps> = ({
  activeCategory,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  totalToolsCount,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  return (
    <div className={`p-4 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
      isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
    }`}>
      {/* Search Input Box */}
      <div className="flex-1 max-w-md">
        <ToolSearch
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search 10 image tools (e.g. compress, background remove, AI upscale)..."
        />
      </div>

      {/* Stats & View Mode Toggle */}
      <div className="flex items-center justify-between md:justify-end space-x-4">
        <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Showing <span className="font-semibold text-emerald-500">{totalToolsCount}</span> tools
          {activeCategory !== 'all' && (
            <span> in <span className="capitalize font-medium">{activeCategory}</span></span>
          )}
        </div>

        <div className={`flex items-center p-1 rounded-xl border ${
          isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
        }`}>
          <button
            onClick={() => onViewModeChange('grid')}
            className={`p-1.5 rounded-lg text-xs transition-all ${
              viewMode === 'grid'
                ? 'bg-emerald-500 text-white shadow-sm'
                : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange('list')}
            className={`p-1.5 rounded-lg text-xs transition-all ${
              viewMode === 'list'
                ? 'bg-emerald-500 text-white shadow-sm'
                : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
            title="List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageToolbar;
