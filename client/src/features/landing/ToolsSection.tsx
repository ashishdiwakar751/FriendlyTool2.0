import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Search,
  FileText,
  FileDigit,
  ArrowLeftRight,
  Scissors,
  Image as ImageIcon,
  Minimize2,
  FileType,
  ScanText,
  BrainCircuit,
  MessageSquareText,
  Languages,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import type { ToolsSectionProps } from './landing.interface.js';
import type { ToolCategory } from './landing.types.js';

export const ToolsSection: React.FC<ToolsSectionProps> = ({
  tools,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
}) => {
  const getToolIcon = (iconName: string) => {
    switch (iconName) {
      case 'FileText':
        return <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
      case 'FileDigit':
        return <FileDigit className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
      case 'ArrowLeftRight':
        return <ArrowLeftRight className="w-5 h-5 text-purple-600 dark:text-purple-400" />;
      case 'Scissors':
        return <Scissors className="w-5 h-5 text-pink-600 dark:text-pink-400" />;
      case 'Image':
        return <ImageIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      case 'Minimize2':
        return <Minimize2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />;
      case 'FileType':
        return <FileType className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
      case 'ScanText':
        return <ScanText className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
      case 'BrainCircuit':
        return <BrainCircuit className="w-5 h-5 text-violet-600 dark:text-violet-400" />;
      case 'MessageSquareText':
        return <MessageSquareText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
      case 'Languages':
        return <Languages className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      default:
        return <Sparkles className="w-5 h-5 text-indigo-600" />;
    }
  };

  const categories: Array<{ id: ToolCategory; label: string }> = [
    { id: 'all', label: 'All Tools' },
    { id: 'pdf', label: 'PDF Tools' },
    { id: 'image', label: 'Image Tools' },
    { id: 'ai', label: 'AI Engines' },
  ];

  return (
    <section id="tools" className="py-24 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            Explore Powerful Modules
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Comprehensive Toolkit for Every Document Need
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
            Select from our catalog of dedicated PDF utilities, intelligent image editors, and AI language processors.
          </p>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm w-full sm:w-auto overflow-x-auto" role="tablist" aria-label="Tool Categories">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.id}
                onClick={() => onCategoryChange(cat.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-200 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                  activeCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tools..."
              aria-label="Search tools"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition-all"
            />
          </div>
        </div>

        {/* Tools Grid */}
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {tools.map((tool) => (
              <motion.div
                key={tool.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className="group relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 hover:shadow-xl hover:border-indigo-300 dark:hover:border-indigo-700/60 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform">
                      {getToolIcon(tool.iconName)}
                    </div>
                    <div className="flex items-center gap-2">
                      {tool.isNew && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          NEW
                        </span>
                      )}
                      {tool.isPopular && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                          POPULAR
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                        {tool.tag}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                    {tool.description}
                  </p>
                </div>

                <Link
                  to={tool.href}
                  className="inline-flex items-center justify-between w-full pt-4 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-700 transition-colors"
                >
                  <span>Launch Tool</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {tools.length === 0 && (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400 font-medium">
              No matching tools found for "{searchQuery}".
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
