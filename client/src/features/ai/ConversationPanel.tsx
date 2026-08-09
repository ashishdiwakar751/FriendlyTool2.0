import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Square,
  RotateCcw,
  Copy,
  Check,
  Paperclip,
  Sparkles,
  Bot,
  User,
  Zap,
  Code,
  Clock,
} from 'lucide-react';
import type { ConversationPanelProps } from './ai.interface.js';

export const ConversationPanel: React.FC<ConversationPanelProps> = ({
  messages,
  isGenerating,
  onSendMessage,
  onStopGeneration,
  onRetryRequest,
  onCopyResponse,
  providerId,
  modelId,
  systemPrompt,
  onSystemPromptChange,
  acceptedFormats = ['.pdf', '.png', '.jpg', '.txt'],
}) => {
  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  const handleSend = () => {
    if ((!inputText.trim() && attachments.length === 0) || isGenerating) return;
    onSendMessage(inputText.trim(), attachments);
    setInputText('');
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (id: string, text: string) => {
    if (onCopyResponse) {
      onCopyResponse(text);
    } else {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(Array.from(e.target.files));
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
                {providerId} Stream
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-indigo-300 border border-slate-700">
                {modelId}
              </span>
            </div>
          </div>
        </div>

        {isGenerating && (
          <button
            type="button"
            onClick={onStopGeneration}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/40 rounded-lg hover:bg-rose-500/30 transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop Generating
          </button>
        )}
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 opacity-60">
            <div className="p-4 rounded-full bg-indigo-500/10 text-indigo-400">
              <Bot className="w-8 h-8" />
            </div>
            <h4 className="text-base font-semibold text-slate-300">Start an AI Conversation</h4>
            <p className="text-xs text-slate-400 max-w-sm">
              Ask questions, request summaries, or upload documents to analyze with {providerId} ({modelId}).
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSystem = msg.role === 'system';

            if (isSystem) {
              return (
                <div key={msg.id} className="flex items-center justify-center my-2">
                  <div className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] text-slate-400 font-mono">
                    System: {msg.content}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} group`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                    isUser
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-slate-800 text-amber-400 border-slate-700'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed border space-y-2 ${
                    isUser
                      ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-100 rounded-tr-none'
                      : 'bg-slate-900 border-slate-800 text-slate-200 rounded-tl-none shadow-md'
                  }`}
                >
                  {/* Attachments Preview */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {msg.attachments.map((att, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-[10px] text-indigo-300 font-mono"
                        >
                          📎 {att}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Body Text */}
                  <div className="whitespace-pre-wrap font-sans text-xs">
                    {msg.content}
                    {isGenerating && msg.id === messages[messages.length - 1]?.id && (
                      <span className="inline-block w-2 h-4 ml-1 bg-amber-400 animate-pulse" />
                    )}
                  </div>

                  {/* Footer metadata & actions */}
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                    <div className="flex items-center gap-2">
                      <span>{msg.timestamp}</span>
                      {msg.tokensUsed && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Zap className="w-3 h-3 text-amber-400" />
                            {msg.tokensUsed} tokens
                          </span>
                        </>
                      )}
                      {msg.processingTimeMs && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-blue-400" />
                            {msg.processingTimeMs}ms
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                        title="Copy text"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {!isUser && onRetryRequest && (
                        <button
                          type="button"
                          onClick={() => onRetryRequest(msg.id)}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                          title="Retry generation"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        {isGenerating && (
          <div className="flex items-center gap-2 text-xs text-amber-400 font-mono animate-pulse pl-11">
            <Bot className="w-4 h-4" />
            <span>AI is typing stream response...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {attachments.map((file, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 text-[10px] rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1"
              >
                📎 {file.name}
                <button
                  type="button"
                  onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}
                  className="hover:text-rose-400"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            multiple
            accept={acceptedFormats.join(',')}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-indigo-300 transition-colors shrink-0"
            title="Attach documents or images"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${providerId} (${modelId})... (Press Enter to send)`}
            rows={1}
            disabled={isGenerating}
            className="flex-1 bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none max-h-24"
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={(!inputText.trim() && attachments.length === 0) || isGenerating}
            className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 shadow-lg shadow-indigo-600/20"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
