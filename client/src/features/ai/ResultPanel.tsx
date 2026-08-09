import React, { useState } from 'react';
import {
  Copy,
  Check,
  Download,
  FileText,
  Code,
  Sparkles,
  Clock,
  Zap,
  RotateCcw,
  Eye,
  FileCode,
} from 'lucide-react';
import type { ResultPanelProps } from './ai.interface.js';

export const ResultPanel: React.FC<ResultPanelProps> = ({
  result,
  isLoading = false,
  onCopy,
  onExport,
  onReset,
  title = 'AI Processing Output',
}) => {
  const [activeTab, setActiveTab] = useState<'markdown' | 'raw' | 'json'>('markdown');
  const [copied, setCopied] = useState(false);

  if (isLoading) {
    return (
      <div className="p-6 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-4 bg-slate-800 rounded w-1/3" />
          <div className="h-4 bg-slate-800 rounded w-1/6" />
        </div>
        <div className="h-32 bg-slate-800/40 rounded-xl" />
        <div className="flex justify-end gap-2">
          <div className="h-8 bg-slate-800 rounded w-20" />
          <div className="h-8 bg-slate-800 rounded w-24" />
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-8 bg-slate-900/40 rounded-2xl border border-slate-800/80 text-center space-y-3">
        <div className="p-3 rounded-full bg-slate-800/60 text-slate-500 inline-block">
          <Sparkles className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-300">No Result Generated Yet</h4>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Submit your text or upload a document to trigger the AI execution pipeline.
        </p>
      </div>
    );
  }

  const handleCopy = () => {
    onCopy(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900/80 rounded-2xl border border-slate-800 overflow-hidden shadow-xl space-y-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between p-4 bg-slate-900 border-b border-slate-800 gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
              <span className="font-mono text-indigo-300">{result.providerId}</span>
              <span>•</span>
              <span className="font-mono">{result.modelId}</span>
            </div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('markdown')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
              activeTab === 'markdown'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3 h-3" />
            Markdown
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('raw')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
              activeTab === 'raw'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3 h-3" />
            Raw Text
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('json')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
              activeTab === 'json'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-3 h-3" />
            JSON
          </button>
        </div>
      </div>

      {/* Content Display */}
      <div className="p-4 bg-slate-950/60 font-mono text-xs text-slate-200 max-h-96 overflow-y-auto leading-relaxed scrollbar-thin">
        {activeTab === 'markdown' && (
          <div className="font-sans whitespace-pre-wrap space-y-2 leading-relaxed">
            {result.content}
          </div>
        )}
        {activeTab === 'raw' && <pre className="whitespace-pre-wrap font-mono">{result.content}</pre>}
        {activeTab === 'json' && (
          <pre className="whitespace-pre text-emerald-400 font-mono">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </div>

      {/* Stats and Action Buttons */}
      <div className="flex flex-wrap items-center justify-between p-4 bg-slate-900 border-t border-slate-800 gap-3">
        <div className="flex items-center gap-4 text-xs text-slate-400 font-mono">
          <span className="flex items-center gap-1 text-amber-400">
            <Zap className="w-3.5 h-3.5" />
            {result.tokensUsed} tokens
          </span>
          <span className="flex items-center gap-1 text-blue-400">
            <Clock className="w-3.5 h-3.5" />
            {result.processingTimeMs} ms
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            Copy
          </button>

          <div className="relative group">
            <button
              type="button"
              onClick={() => onExport(result.content, 'md')}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-lg shadow-indigo-600/20"
            >
              <Download className="w-3.5 h-3.5" />
              Export .MD
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
