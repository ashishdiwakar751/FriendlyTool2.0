import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Star, ArrowRight } from 'lucide-react';
import type { ToolCardProps } from './image.interface.js';
import { appFoundationService } from '../../services/app.service.js';
import { DynamicIcon } from '../../components/common/DynamicIcon.js';

export const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  isFavorite,
  onToggleFavorite,
  onClick,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(tool.id);
  };

  return (
    <motion.div
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onClick(tool)}
      className={`group relative p-5 rounded-2xl border cursor-pointer flex flex-col justify-between transition-all ${
        isDark
          ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-900 shadow-lg shadow-slate-950/50'
          : 'bg-white border-slate-200 hover:border-emerald-500/50 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5'
      }`}
    >
      {/* Top bar with Icon, Badge, and Favorite Star */}
      <div className="flex items-start justify-between mb-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-500/10 via-teal-500/10 to-cyan-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
          <DynamicIcon name={tool.iconName} fallbackName="ImageIcon" className="w-5 h-5" />
        </div>

        <div className="flex items-center space-x-2">
          {tool.badge && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center space-x-1">
              {tool.badge.includes('AI') && <Sparkles className="w-2.5 h-2.5 inline mr-0.5" />}
              <span>{tool.badge}</span>
            </span>
          )}

          <button
            onClick={handleFavoriteClick}
            className={`p-1.5 rounded-lg transition-colors ${
              isFavorite
                ? 'text-amber-500 hover:bg-amber-500/10'
                : isDark
                ? 'text-slate-600 hover:text-slate-400 hover:bg-slate-800'
                : 'text-slate-300 hover:text-slate-500 hover:bg-slate-100'
            }`}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-500 text-amber-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-1.5 mb-4">
        <h3 className={`font-bold text-sm group-hover:text-emerald-500 transition-colors ${
          isDark ? 'text-slate-100' : 'text-slate-900'
        }`}>
          {tool.name}
        </h3>
        <p className={`text-xs line-clamp-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {tool.description}
        </p>
      </div>

      {/* Footer link */}
      <div className="pt-3 border-t border-slate-700/20 flex items-center justify-between">
        <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {tool.usageCount.toLocaleString()} uses
        </span>
        <div className="flex items-center text-xs font-semibold text-emerald-500 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
          <span>Open Tool</span>
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </div>
      </div>
    </motion.div>
  );
};

export default ToolCard;
