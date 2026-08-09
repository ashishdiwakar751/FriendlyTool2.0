import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, ArrowUpRight } from 'lucide-react';
import type { ToolShortcutsProps } from './dashboard.interface.js';
import type { ToolShortcutItem } from './dashboard.types.js';
import { DynamicIcon } from '../../components/common/DynamicIcon.js';

export const ToolShortcuts: React.FC<ToolShortcutsProps> = ({
  tools,
  isLoading,
  onToggleFavorite,
  searchKeyword = '',
}) => {
  const navigate = useNavigate();

  const filteredTools = searchKeyword
    ? tools.filter(
        (t) =>
          t.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
          t.description.toLowerCase().includes(searchKeyword.toLowerCase())
      )
    : tools;

  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-xl flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Favorite Tools</h2>
            <p className="text-xs text-slate-400 mt-0.5">Quick access shortcuts to your preferred tools</p>
          </div>
          <span className="text-xs text-indigo-400 font-semibold bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
            {tools.filter((t) => t.isFavorite).length} Pinned
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-slate-950/40 border border-slate-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin">
            {filteredTools.map((tool: ToolShortcutItem, idx: number) => {
              return (
                <motion.div
                  key={tool.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04 }}
                  className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/70 hover:border-slate-700 transition-all group flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <DynamicIcon name={tool.icon} fallbackName="Sparkles" className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                          {tool.name}
                          {tool.badge && (
                            <span className="text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.2 rounded">
                              {tool.badge}
                            </span>
                          )}
                        </h3>
                        <span className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider">
                          {tool.category}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onToggleFavorite(tool.id)}
                      aria-label={tool.isFavorite ? `Unpin ${tool.name} from favorites` : `Pin ${tool.name} to favorites`}
                      className={`p-1.5 rounded-lg transition-colors ${
                        tool.isFavorite
                          ? 'text-amber-400 hover:text-amber-300 bg-amber-500/10'
                          : 'text-slate-500 hover:text-slate-300 bg-slate-900'
                      }`}
                      title={tool.isFavorite ? 'Unpin favorite' : 'Pin to favorites'}
                    >
                      <Star className={`w-4 h-4 ${tool.isFavorite ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 mt-2.5 line-clamp-2">{tool.description}</p>

                  <div className="mt-3 pt-2.5 border-t border-slate-900 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">{tool.usageCount} uses</span>
                    <button
                      onClick={() => navigate(tool.route)}
                      className="text-indigo-400 group-hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
                      aria-label={`Open ${tool.name}`}
                    >
                      Open Tool <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ToolShortcuts;
