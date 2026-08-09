import React from 'react';
import { Search, Sparkles, Plus, SlidersHorizontal } from 'lucide-react';
import { ProviderSelector } from './ProviderSelector.js';
import { ModelSelector } from './ModelSelector.js';
import type { AiToolbarProps } from './ai.interface.js';

export const AiToolbar: React.FC<AiToolbarProps> = ({
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  activeProviderId,
  onProviderChange,
  activeModelId,
  onModelChange,
  providers,
  models,
  onNewChat,
  totalToolsCount,
}) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-3">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search AI tools, chat, OCR..."
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Engine Selectors & Actions */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <ProviderSelector
            providers={providers}
            selectedProviderId={activeProviderId}
            onSelectProvider={onProviderChange}
            compact
          />

          <ModelSelector
            models={models}
            selectedModelId={activeModelId}
            onSelectModel={onModelChange}
            compact
          />

          {onNewChat && (
            <button
              type="button"
              onClick={onNewChat}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              New Chat
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
