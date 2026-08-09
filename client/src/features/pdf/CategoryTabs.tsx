import React from 'react';
import { motion } from 'framer-motion';
import { Grid, FileText, RefreshCw, ShieldCheck, Eye, Sparkles } from 'lucide-react';
import type { CategoryTabsProps } from './pdf.interface.js';
import type { PdfCategoryType } from './pdf.types.js';
import { appFoundationService } from '../../services/app.service.js';

const categoryIcons: Record<PdfCategoryType, React.ElementType> = {
  all: Grid,
  basic: FileText,
  conversion: RefreshCw,
  security: ShieldCheck,
  ocr: Eye,
  ai: Sparkles,
};

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  categories,
  activeCategory,
  onSelectCategory,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  return (
    <div className="overflow-x-auto no-scrollbar pb-2 mb-6">
      <div className="flex items-center space-x-2 min-w-max">
        {categories.map((cat) => {
          const Icon = categoryIcons[cat.id] || Grid;
          const isActive = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`relative flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'text-white'
                  : isDark
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeCategoryBg"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 shadow-md shadow-rose-500/20"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <span className="relative z-10 flex items-center space-x-2">
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-rose-500'}`} />
                <span>{cat.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : isDark
                      ? 'bg-slate-800 text-slate-400'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat.count}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CategoryTabs;
