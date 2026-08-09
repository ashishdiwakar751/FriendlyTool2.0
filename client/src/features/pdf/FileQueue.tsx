import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Trash2, ArrowUp, ArrowDown, Play, Sparkles, SlidersHorizontal } from 'lucide-react';
import type { FileQueueProps } from './pdf.interface.js';
import type { PdfProcessingOptions } from './pdf.types.js';
import { appFoundationService } from '../../services/app.service.js';

export const FileQueue: React.FC<FileQueueProps> = ({
  files,
  onRemoveFile,
  onClearAll,
  onReorderFiles,
  onProcessFiles,
  isProcessing,
  activeTool,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';
  const [showOptions, setShowOptions] = useState(false);
  const [compressionLevel, setCompressionLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [password, setPassword] = useState('');

  if (files.length === 0) {
    return null;
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const moveUp = (index: number) => {
    if (index === 0 || !onReorderFiles) return;
    const updated = [...files];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    onReorderFiles(updated);
  };

  const moveDown = (index: number) => {
    if (index === files.length - 1 || !onReorderFiles) return;
    const updated = [...files];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    onReorderFiles(updated);
  };

  const handleProcess = () => {
    const options: PdfProcessingOptions = {
      compressionLevel,
      watermarkText: activeTool?.id === 'watermark' ? watermarkText : undefined,
      password: activeTool?.id === 'lock' ? password : undefined,
    };
    onProcessFiles(options);
  };

  return (
    <div className={`p-6 rounded-3xl border mb-8 transition-colors ${
      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-lg'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-700/30">
        <div>
          <h3 className={`font-bold text-base flex items-center space-x-2 ${
            isDark ? 'text-slate-100' : 'text-slate-900'
          }`}>
            <span>Selected File Queue</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
              {files.length} {files.length === 1 ? 'file' : 'files'}
            </span>
          </h3>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Ready for processing with {activeTool ? activeTool.name : 'PDF Engine'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowOptions(!showOptions)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
              showOptions
                ? 'bg-rose-500 text-white border-rose-500'
                : isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Options</span>
          </button>

          <button
            onClick={onClearAll}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors`}
          >
            Clear Queue
          </button>
        </div>
      </div>

      {/* Options Panel */}
      <AnimatePresence>
        {showOptions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-slate-700/30 py-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {activeTool?.id === 'compress' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Compression Ratio
                  </label>
                  <select
                    value={compressionLevel}
                    onChange={(e) => setCompressionLevel(e.target.value as 'low' | 'medium' | 'high')}
                    className={`w-full p-2 rounded-xl border font-medium ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="low">Low Compression (Highest Visual Quality)</option>
                    <option value="medium">Medium Compression (Recommended Balance)</option>
                    <option value="high">High Compression (Smallest File Size)</option>
                  </select>
                </div>
              )}

              {activeTool?.id === 'watermark' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Watermark Text
                  </label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="Enter text stamp..."
                    className={`w-full p-2 rounded-xl border font-medium ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              )}

              {activeTool?.id === 'lock' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Document Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set protection password..."
                    className={`w-full p-2 rounded-xl border font-medium ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Items List */}
      <div className="py-4 space-y-2 max-h-72 overflow-y-auto pr-1">
        <AnimatePresence>
          {files.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                isDark ? 'bg-slate-800/60 border-slate-700/60' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {item.name}
                  </p>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                    <span>{formatFileSize(item.size)}</span>
                    {item.pageCount && <span>• {item.pageCount} pages</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-1 shrink-0 ml-2">
                {onReorderFiles && files.length > 1 && (
                  <>
                    <button
                      disabled={index === 0}
                      onClick={() => moveUp(index)}
                      className={`p-1 rounded-md text-slate-400 hover:text-white disabled:opacity-30`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={index === files.length - 1}
                      onClick={() => moveDown(index)}
                      className={`p-1 rounded-md text-slate-400 hover:text-white disabled:opacity-30`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  onClick={() => onRemoveFile(item.id)}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Remove file"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Footer Action Button */}
      <div className="pt-4 border-t border-slate-700/30 flex items-center justify-between">
        <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Total payload: {formatFileSize(files.reduce((acc, f) => acc + f.size, 0))}
        </span>

        <button
          onClick={handleProcess}
          disabled={isProcessing}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-500 via-red-500 to-amber-500 text-white font-bold text-xs flex items-center space-x-2 shadow-lg shadow-rose-500/25 hover:opacity-95 disabled:opacity-50 transition-all"
        >
          {activeTool?.badge?.includes('AI') ? (
            <Sparkles className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 fill-white" />
          )}
          <span>
            {isProcessing ? 'Processing Queue...' : `Execute ${activeTool ? activeTool.name : 'Job'}`}
          </span>
        </button>
      </div>
    </div>
  );
};

export default FileQueue;
