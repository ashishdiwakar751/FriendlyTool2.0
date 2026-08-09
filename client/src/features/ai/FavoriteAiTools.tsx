import React from 'react';
import { Star, Sparkles, ArrowRight, ScanText, Languages, FileText, FileCode, Bot, MessageSquare } from 'lucide-react';
import type { FavoriteAiToolsProps } from './ai.interface.js';
import type { AiTool } from './ai.types.js';

export const FavoriteAiTools: React.FC<FavoriteAiToolsProps> = ({
  tools,
  onSelectTool,
  onToggleFavorite,
  isLoading = false,
}) => {
  const getToolIcon = (iconName: string) => {
    switch (iconName) {
      case 'Sparkles':
        return <Sparkles className="w-5 h-5 text-amber-400" />;
      case 'ScanText':
        return <ScanText className="w-5 h-5 text-emerald-400" />;
      case 'Languages':
        return <Languages className="w-5 h-5 text-blue-400" />;
      case 'FileText':
        return <FileText className="w-5 h-5 text-purple-400" />;
      case 'FileCode':
        return <FileCode className="w-5 h-5 text-indigo-400" />;
      case 'Bot':
        return <Bot className="w-5 h-5 text-rose-400" />;
      default:
        return <MessageSquare className="w-5 h-5 text-indigo-400" />;
    }
  };

  return (
    <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-4 space-y-3 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          <h3 className="text-sm font-semibold text-slate-200">Favorite AI Utilities</h3>
        </div>
        <span className="text-[11px] text-slate-400 font-mono">{tools.length} pinned</span>
      </div>

      {isLoading ? (
        <div className="p-4 text-center text-xs text-slate-500">Loading favorite tools...</div>
      ) : tools.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-500">
          No favorite tools pinned yet. Click the star icon on any AI tool card to add.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tools.map((tool: AiTool) => (
            <div
              key={tool.id}
              onClick={() => onSelectTool(tool)}
              className="group p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/40 transition-all cursor-pointer flex flex-col justify-between space-y-2 relative"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    {getToolIcon(tool.iconName)}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300 transition-colors">
                      {tool.name}
                    </h4>
                    <span className="text-[10px] text-slate-400">{tool.category}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(tool.id);
                  }}
                  className="p-1 rounded text-amber-400 hover:bg-slate-800 transition-colors"
                  title="Remove from favorites"
                >
                  <Star className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>

              <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{tool.description}</p>

              <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500 border-t border-slate-800/60">
                <span>{tool.usageCount.toLocaleString()} uses</span>
                <span className="flex items-center gap-1 text-indigo-400 group-hover:translate-x-0.5 transition-transform font-medium">
                  Launch <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
