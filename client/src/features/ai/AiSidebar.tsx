import React from 'react';
import {
  Sparkles,
  MessageSquare,
  ScanText,
  Languages,
  FileText,
  FileCode,
  Bot,
  Star,
  History,
  Terminal,
  ChevronRight,
  X,
  Grid,
} from 'lucide-react';
import { DynamicIcon } from '../../components/common/DynamicIcon.js';
import type { AiSidebarProps } from './ai.interface.js';
import type { AiCategoryType, AiCategory } from './ai.types.js';

export const AiSidebar: React.FC<AiSidebarProps> = ({
  isOpen,
  onClose,
  activeCategory,
  onSelectCategory,
  categories,
  favoritesCount = 0,
  historyCount = 0,
  activeProviderId,
  onProviderChange,
  onOpenHistory,
  onOpenTemplates,
}) => {
  const getCategoryIcon = (iconName: string) => {
    return <DynamicIcon name={iconName} fallbackName="Sparkles" className="w-4 h-4 text-indigo-400" />;
  };

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 w-64 bg-slate-900 border-r border-slate-800 z-50 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col justify-between p-4 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-600 to-amber-500 text-white shadow-lg shadow-indigo-500/20">
                <Sparkles className="w-5 h-5 animate-spin-slow" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100 tracking-tight">AI Tools Studio</h2>
                <p className="text-[10px] text-slate-400 font-mono">v2.5 Multi-Engine</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Utility Actions */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={onOpenHistory}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-400" />
                <span>Chat Sessions</span>
              </div>
              {historyCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-[10px]">
                  {historyCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenTemplates}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-amber-400" />
                <span>Prompt Library</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>

          {/* Category Navigation */}
          <div className="space-y-2">
            <div className="px-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              AI Tool Modules
            </div>

            <nav className="space-y-1">
              {categories.map((cat: AiCategory) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id as AiCategoryType);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/20'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {getCategoryIcon(cat.iconName)}
                      <span>{cat.name}</span>
                    </div>
                    {cat.count > 0 && (
                      <span
                        className={`px-1.5 py-0.2 text-[10px] font-mono rounded ${
                          isActive ? 'bg-indigo-800/60 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {cat.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer / Engine Status */}
        <div className="pt-4 border-t border-slate-800/80 space-y-2">
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">Active AI Engine</span>
              <span className="flex items-center gap-1 text-emerald-400 text-[10px] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Online
              </span>
            </div>
            <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
              {activeProviderId}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
