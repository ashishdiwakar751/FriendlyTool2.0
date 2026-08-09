import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  Download,
  ShieldCheck,
  RotateCcw,
  FileCheck,
  Zap,
  Copy,
} from 'lucide-react';
import type { ResultPanelProps } from './pdf.interface.js';
import { appFoundationService } from '../../services/app.service.js';

export const ResultPanel: React.FC<ResultPanelProps> = ({
  result,
  onDownload,
  onReset,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    appFoundationService.showToast('info', 'Secure download link copied to clipboard');
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`p-8 rounded-3xl border mb-8 transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xl'
      }`}
    >
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Success Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/10">
            <CheckCircle className="w-8 h-8" />
          </div>
          <div>
            <h2 className={`text-2xl font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Your PDF is Ready!
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Successfully executed <span className="font-semibold text-rose-500">{result.toolName}</span> in {(result.durationMs / 1000).toFixed(1)}s
            </p>
          </div>
        </div>

        {/* Analytics & Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className={`p-4 rounded-2xl border text-center ${
            isDark ? 'bg-slate-800/40 border-slate-700/50' : 'bg-slate-50 border-slate-200'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Original Size
            </span>
            <span className={`text-sm font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {formatSize(result.originalSizeTotal)}
            </span>
          </div>

          <div className={`p-4 rounded-2xl border text-center ${
            isDark ? 'bg-slate-800/40 border-slate-700/50' : 'bg-slate-50 border-slate-200'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Output Size
            </span>
            <span className="text-sm font-extrabold text-emerald-500">
              {formatSize(result.resultSizeTotal)}
            </span>
          </div>

          <div className={`p-4 rounded-2xl border text-center ${
            isDark ? 'bg-slate-800/40 border-slate-700/50' : 'bg-slate-50 border-slate-200'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Efficiency
            </span>
            <span className="text-sm font-extrabold text-amber-500 flex items-center justify-center space-x-0.5">
              <Zap className="w-3.5 h-3.5 fill-amber-500" />
              <span>{result.savingsPercentage}%</span>
            </span>
          </div>

          <div className={`p-4 rounded-2xl border text-center ${
            isDark ? 'bg-slate-800/40 border-slate-700/50' : 'bg-slate-50 border-slate-200'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Files Output
            </span>
            <span className={`text-sm font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {result.resultFiles.length} {result.resultFiles.length === 1 ? 'File' : 'Files'}
            </span>
          </div>
        </div>

        {/* AI Summary note if present */}
        {result.summaryText && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-slate-300 space-y-1">
            <span className="font-bold text-rose-500 block">AI Summary Output:</span>
            <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{result.summaryText}</p>
          </div>
        )}

        {/* Result File List */}
        <div className="space-y-3">
          {result.resultFiles.map((file) => (
            <div
              key={file.id}
              className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shrink-0">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className={`text-sm font-bold truncate ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {file.name}
                  </h4>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {formatSize(file.size)} {file.pages ? `• ${file.pages} pages` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onDownload(file.downloadUrl, file.name)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-rose-500/20 hover:opacity-95 transition-all shrink-0 ml-3"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            </div>
          ))}
        </div>

        {/* Secondary Actions */}
        <div className="pt-4 border-t border-slate-700/30 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onReset}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 border transition-all ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Process Another File</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopyLink}
              className={`p-2.5 rounded-xl border text-xs font-medium transition-all ${
                isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
              title="Copy Download Link"
            >
              <Copy className="w-4 h-4" />
            </button>

            <button
              onClick={() => onDownload(result.resultFiles[0]?.downloadUrl || '#', 'secure_download.pdf')}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold text-emerald-500 border-emerald-500/30 bg-emerald-500/10 flex items-center space-x-1.5 hover:bg-emerald-500/20 transition-all`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Secure Vault Download</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ResultPanel;
