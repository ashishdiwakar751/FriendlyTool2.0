import React from 'react';
import { Star } from 'lucide-react';
import type { FavoriteImageToolsProps } from './image.interface.js';
import ToolCard from './ToolCard.js';
import { appFoundationService } from '../../services/app.service.js';

export const FavoriteImageTools: React.FC<FavoriteImageToolsProps> = ({
  tools,
  onSelectTool,
  onToggleFavorite,
  isLoading = false,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  if (tools.length === 0 && !isLoading) {
    return null;
  }

  return (
    <div className={`p-6 rounded-3xl border mb-8 transition-colors ${
      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-700/30 mb-6">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
          </div>
          <div>
            <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Favorite Image Tools
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Quick access shortcuts
            </p>
          </div>
        </div>

        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
          {tools.length} Saved
        </span>
      </div>

      {/* Tools Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-800/40 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isFavorite={true}
              onToggleFavorite={onToggleFavorite}
              onClick={onSelectTool}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FavoriteImageTools;
