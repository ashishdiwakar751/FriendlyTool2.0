import React, { useState } from 'react';
import { Code, Sparkles, BookOpen, Layers, Terminal, Copy, Check } from 'lucide-react';
import type { PromptEditorProps } from './ai.interface.js';
import type { PromptTemplate } from './ai.types.js';

export const PromptEditor: React.FC<PromptEditorProps> = ({
  prompt,
  onChange,
  systemPrompt = '',
  onSystemPromptChange,
  templates = [],
  onSelectTemplate,
  disabled = false,
  placeholder = 'Enter system instructions or custom prompt template...',
  title = 'AI Prompt Editor',
}) => {
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [copied, setCopied] = useState(false);

  const wordCount = prompt.trim() ? prompt.trim().split(/\s+/).length : 0;
  const charCount = prompt.length;

  const handleCopy = () => {
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const insertVariable = (varName: string) => {
    onChange(`${prompt} ${varName}`);
  };

  return (
    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-4 shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
            <p className="text-[11px] text-slate-400">Customize context window & prompt parameters</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onSystemPromptChange && (
            <button
              type="button"
              onClick={() => setShowSystemPrompt(!showSystemPrompt)}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                showSystemPrompt || systemPrompt
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              System Prompt
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            disabled={!prompt}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50"
            title="Copy prompt text"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Preset Templates Selector */}
      {templates.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              Prompt Templates
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {templates.map((tpl: PromptTemplate) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  if (onSelectTemplate) onSelectTemplate(tpl);
                  else {
                    onChange(tpl.promptText);
                    if (tpl.systemPrompt && onSystemPromptChange) {
                      onSystemPromptChange(tpl.systemPrompt);
                    }
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-indigo-600/20 hover:border-indigo-500/40 border border-slate-700/60 text-slate-300 text-xs whitespace-nowrap transition-all flex items-center gap-1.5 group shrink-0"
              >
                <BookOpen className="w-3 h-3 text-slate-400 group-hover:text-indigo-400" />
                <span>{tpl.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* System Prompt Field */}
      {onSystemPromptChange && (showSystemPrompt || systemPrompt) && (
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
            <Layers className="w-3 h-3" />
            System Instructions (Behavior Constraint)
          </label>
          <textarea
            value={systemPrompt}
            onChange={(e) => onSystemPromptChange(e.target.value)}
            placeholder="E.g., You are a Senior AI Researcher. Always output clean Markdown tables..."
            rows={2}
            className="w-full bg-slate-950/80 border border-indigo-500/30 rounded-lg p-2.5 text-xs text-indigo-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors font-mono resize-y"
          />
        </div>
      )}

      {/* Main Prompt Input Area */}
      <div className="space-y-1">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            placeholder={placeholder}
            rows={5}
            className="w-full bg-slate-950/90 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-mono resize-y leading-relaxed shadow-inner"
          />
        </div>

        {/* Dynamic Variable Shortcuts & Counters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="text-slate-500">Insert Tag:</span>
            {['{document}', '{target_lang}', '{format_markdown}', '{summary_type}'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => insertVariable(v)}
                className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-indigo-300 hover:bg-slate-700 transition-colors font-mono"
              >
                {v}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>{wordCount} words</span>
            <span>•</span>
            <span>{charCount} chars</span>
          </div>
        </div>
      </div>
    </div>
  );
};
