import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Image as ImageIcon, Trash2, ArrowUp, ArrowDown, Play, Sparkles, SlidersHorizontal } from 'lucide-react';
import type { FileQueueProps } from './image.interface.js';
import type { ImageProcessingOptions } from './image.types.js';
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
  const [showOptions, setShowOptions] = useState(true);

  // Tool Specific Options State
  const [quality, setQuality] = useState<number>(85);
  const [format, setFormat] = useState<'jpg' | 'png' | 'webp' | 'avif'>('png');
  const [width, setWidth] = useState<number>(1920);
  const [height, setHeight] = useState<number>(1080);
  const [watermarkText, setWatermarkText] = useState('FriendlyTool Studio');
  const [scaleFactor, setScaleFactor] = useState<2 | 4>(2);
  const [targetBgColor, setTargetBgColor] = useState('#ffffff');
  const [ocrLanguage, setOcrLanguage] = useState('eng');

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
    const options: ImageProcessingOptions = {
      quality,
      format,
      width,
      height,
      watermarkText: activeTool?.id === 'watermark' ? watermarkText : undefined,
      scaleFactor: activeTool?.id === 'ai-upscale' ? scaleFactor : undefined,
      targetBgColor: activeTool?.id === 'bg-change' ? targetBgColor : undefined,
      ocrLanguage: activeTool?.id === 'ocr' ? ocrLanguage : undefined,
    };
    onProcessFiles(options);
  };

  return (
    <div className={`p-6 rounded-3xl border mb-8 transition-colors ${
      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-lg'
    }`}>
      {/* Queue Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-700/30">
        <div>
          <h3 className={`font-bold text-base flex items-center space-x-2 ${
            isDark ? 'text-slate-100' : 'text-slate-900'
          }`}>
            <span>Image Queue</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              {files.length} {files.length === 1 ? 'image' : 'images'}
            </span>
          </h3>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Ready for processing with {activeTool ? activeTool.name : 'Image Engine'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowOptions(!showOptions)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
              showOptions
                ? 'bg-emerald-500 text-white border-emerald-500'
                : isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Parameters</span>
          </button>

          <button
            onClick={onClearAll}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium text-emerald-500 hover:bg-emerald-500/10 transition-colors`}
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Tool Processing Parameters Panel */}
      <AnimatePresence>
        {showOptions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-slate-700/30 py-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {/* Compress Tool Option */}
              {activeTool?.id === 'compress' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Output Quality: {quality}%
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              )}

              {/* Format Conversion Option */}
              {(activeTool?.id === 'convert' || activeTool?.id === 'compress') && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Target Format
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as 'jpg' | 'png' | 'webp' | 'avif')}
                    className={`w-full p-2 rounded-xl border font-medium ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="png">PNG (Lossless & Transparency)</option>
                    <option value="webp">WebP (Next-Gen Compressed Web)</option>
                    <option value="jpg">JPG (Standard Photo)</option>
                    <option value="avif">AVIF (Ultra Efficient Compression)</option>
                  </select>
                </div>
              )}

              {/* Resize Options */}
              {activeTool?.id === 'resize' && (
                <>
                  <div>
                    <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Target Width (px)
                    </label>
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(Number(e.target.value))}
                      className={`w-full p-2 rounded-xl border font-medium ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Target Height (px)
                    </label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(Number(e.target.value))}
                      className={`w-full p-2 rounded-xl border font-medium ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                </>
              )}

              {/* Watermark Option */}
              {activeTool?.id === 'watermark' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Watermark Text
                  </label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="Enter stamp..."
                    className={`w-full p-2 rounded-xl border font-medium ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              )}

              {/* AI Upscale Option */}
              {activeTool?.id === 'ai-upscale' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Scale Factor
                  </label>
                  <div className="flex space-x-2">
                    {[2, 4].map((factor) => (
                      <button
                        key={factor}
                        type="button"
                        onClick={() => setScaleFactor(factor as 2 | 4)}
                        className={`flex-1 py-2 rounded-xl border font-bold text-xs transition-all ${
                          scaleFactor === factor
                            ? 'bg-emerald-500 text-white border-emerald-500'
                            : isDark
                            ? 'bg-slate-800 border-slate-700 text-slate-300'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {factor}x Upscale (Super-Res)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Background Change Option */}
              {activeTool?.id === 'bg-change' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Solid Color Backdrop
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={targetBgColor}
                      onChange={(e) => setTargetBgColor(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0"
                    />
                    <input
                      type="text"
                      value={targetBgColor}
                      onChange={(e) => setTargetBgColor(e.target.value)}
                      className={`flex-1 p-2 rounded-xl border font-mono ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* OCR Option */}
              {activeTool?.id === 'ocr' && (
                <div>
                  <label className={`block font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    OCR Language Model
                  </label>
                  <select
                    value={ocrLanguage}
                    onChange={(e) => setOcrLanguage(e.target.value)}
                    className={`w-full p-2 rounded-xl border font-medium ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="eng">English (Auto Neural)</option>
                    <option value="spa">Spanish (Español)</option>
                    <option value="fra">French (Français)</option>
                    <option value="deu">German (Deutsch)</option>
                    <option value="chi_sim">Chinese Simplified</option>
                  </select>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Items List with Thumbnail Preview */}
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
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-700/30 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {item.name}
                  </p>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                    <span>{formatFileSize(item.size)}</span>
                    {item.width && item.height && <span>• {item.width}×{item.height}px</span>}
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
                  className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                  title="Remove image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Action Footer */}
      <div className="pt-4 border-t border-slate-700/30 flex items-center justify-between">
        <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Total payload: {formatFileSize(files.reduce((acc, f) => acc + f.size, 0))}
        </span>

        <button
          onClick={handleProcess}
          disabled={isProcessing}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-bold text-xs flex items-center space-x-2 shadow-lg shadow-teal-500/25 hover:opacity-95 disabled:opacity-50 transition-all"
        >
          {activeTool?.badge?.includes('AI') ? (
            <Sparkles className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 fill-white" />
          )}
          <span>
            {isProcessing ? 'Processing Images...' : `Execute ${activeTool ? activeTool.name : 'Job'}`}
          </span>
        </button>
      </div>
    </div>
  );
};

export default FileQueue;
