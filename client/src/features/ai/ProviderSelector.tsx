import React from 'react';
import { Sparkles, Cpu, Brain, Server, Check, ChevronDown } from 'lucide-react';
import type { ProviderSelectorProps } from './ai.interface.js';
import type { AiProviderId } from './ai.types.js';

export const ProviderSelector: React.FC<ProviderSelectorProps> = ({
  providers,
  selectedProviderId,
  onSelectProvider,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const getProviderIcon = (iconName: string) => {
    switch (iconName) {
      case 'Sparkles':
        return <Sparkles className="w-4 h-4 text-amber-400" />;
      case 'Cpu':
        return <Cpu className="w-4 h-4 text-emerald-400" />;
      case 'Brain':
        return <Brain className="w-4 h-4 text-purple-400" />;
      case 'Server':
        return <Server className="w-4 h-4 text-blue-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-indigo-400" />;
    }
  };

  const activeProvider = providers.find((p) => p.id === selectedProviderId) || providers[0];

  if (compact) {
    return (
      <div className="relative inline-block text-left">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-200 text-xs font-medium transition-colors shadow-sm"
        >
          {activeProvider && getProviderIcon(activeProvider.iconName)}
          <span className="font-semibold">{activeProvider?.name || 'Select Provider'}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl z-50 p-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                AI Engine Provider
              </div>
              {providers.map((provider) => {
                const isSelected = provider.id === selectedProviderId;
                return (
                  <button
                    key={provider.id}
                    onClick={() => {
                      onSelectProvider(provider.id as AiProviderId);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors ${
                      isSelected
                        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {getProviderIcon(provider.iconName)}
                      <div className="text-left">
                        <div className="font-medium flex items-center gap-1.5">
                          {provider.name}
                          {provider.badge && (
                            <span className="px-1.5 py-0.2 text-[9px] font-semibold bg-indigo-500/20 text-indigo-400 rounded">
                              {provider.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 line-clamp-1">{provider.description}</div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {providers.map((provider) => {
        const isSelected = provider.id === selectedProviderId;
        return (
          <button
            key={provider.id}
            onClick={() => onSelectProvider(provider.id as AiProviderId)}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              isSelected
                ? 'bg-gradient-to-br from-indigo-950/40 to-slate-900 border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700/50">
                  {getProviderIcon(provider.iconName)}
                </div>
                <span className="font-semibold text-sm text-slate-100">{provider.name}</span>
              </div>
              {isSelected ? (
                <span className="p-1 rounded-full bg-indigo-500/20 text-indigo-400">
                  <Check className="w-3.5 h-3.5" />
                </span>
              ) : (
                provider.badge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    {provider.badge}
                  </span>
                )
              )}
            </div>
            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{provider.description}</p>
          </button>
        );
      })}
    </div>
  );
};
