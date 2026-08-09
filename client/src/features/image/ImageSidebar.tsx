import React from 'react';
import { motion } from 'framer-motion';
import {
  Grid,
  Crop,
  Zap,
  Sparkles,
  Star,
  Clock,
  X,
  Layers,
} from 'lucide-react';
import type { ImageSidebarProps } from './image.interface.js';
import type { ImageCategoryType } from './image.types.js';
import { appFoundationService } from '../../services/app.service.js';

const categoryIcons: Record<ImageCategoryType, React.ElementType> = {
  all: Grid,
  basic: Crop,
  compression: Zap,
  ai: Sparkles,
};

export const ImageSidebar: React.FC<ImageSidebarProps> = ({
  isOpen: _isOpen,
  onClose,
  activeCategory,
  onSelectCategory,
  categories,
  favoritesCount = 4,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Mobile Header */}
      <div className="flex items-center justify-between lg:hidden pb-4 border-b border-slate-700/30">
        <span className="font-bold text-sm uppercase tracking-wider text-emerald-500">Image Navigation</span>
        <button
          onClick={onClose}
          className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Categories Navigation */}
      <div className="space-y-1">
        <p className={`text-[11px] font-bold uppercase tracking-wider px-3 mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Categories
        </p>

        {categories.map((cat) => {
          const IconComponent = categoryIcons[cat.id] || Grid;
          const isActive = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-md shadow-teal-500/20'
                  : isDark
                  ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <IconComponent className={`w-4 h-4 ${isActive ? 'text-white' : 'text-emerald-500'}`} />
                <span>{cat.name}</span>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : isDark
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick Shortcuts */}
      <div className="space-y-1 pt-4 border-t border-slate-700/20">
        <p className={`text-[11px] font-bold uppercase tracking-wider px-3 mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Shortcuts
        </p>
        <button
          onClick={() => onSelectCategory('all')}
          className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
            isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <Star className="w-3.5 h-3.5 text-amber-500" />
            <span>Favorite Tools</span>
          </div>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500">
            {favoritesCount}
          </span>
        </button>

        <button
          onClick={() => onSelectCategory('all')}
          className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
            isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <Clock className="w-3.5 h-3.5 text-cyan-500" />
            <span>Recent Edits</span>
          </div>
        </button>
      </div>

      {/* GPU Acceleration Banner */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="mt-auto p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/10 to-cyan-500/5 border border-emerald-500/20 relative overflow-hidden"
      >
        <div className="relative z-10 space-y-2">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-bold text-emerald-500">GPU AI Acceleration</span>
          </div>
          <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Process image background removal & 4K upscaling in sub-seconds.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default ImageSidebar;
