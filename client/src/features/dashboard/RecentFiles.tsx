import React from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Clock, CheckCircle2, AlertCircle, Loader2, ArrowUpRight } from 'lucide-react';
import type { RecentFilesProps } from './dashboard.interface.js';
import type { RecentFileItem } from './dashboard.types.js';

export const RecentFiles: React.FC<RecentFilesProps> = ({
  files,
  isLoading,
  onDownloadFile,
  onViewAllFiles,
  searchKeyword = '',
}) => {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getRelativeTime = (isoString: string): string => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const mins = Math.floor(diffMs / (1000 * 60));
      if (mins < 1) return 'Just now';
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    } catch {
      return isoString;
    }
  };

  const filteredFiles = searchKeyword
    ? files.filter(
        (f) =>
          f.filename.toLowerCase().includes(searchKeyword.toLowerCase()) ||
          f.toolUsed.toLowerCase().includes(searchKeyword.toLowerCase())
      )
    : files;

  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-xl flex flex-col h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Recent Files</h2>
          <p className="text-xs text-slate-400 mt-0.5">Your recently processed & created files</p>
        </div>
        {onViewAllFiles && (
          <button
            onClick={onViewAllFiles}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
          >
            View All <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/40 border border-slate-800/50 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-slate-800 rounded-lg" />
                <div className="space-y-2">
                  <div className="w-36 h-4 bg-slate-800 rounded" />
                  <div className="w-24 h-3 bg-slate-800 rounded" />
                </div>
              </div>
              <div className="w-8 h-8 bg-slate-800 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center text-slate-500 mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-300">No files found</p>
          <p className="text-xs text-slate-400 mt-1">
            {searchKeyword ? `No files matching "${searchKeyword}"` : 'Processed files will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1 scrollbar-thin">
          {filteredFiles.map((file: RecentFileItem, idx: number) => (
            <motion.div
              key={file.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.04 }}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-800/60 hover:border-slate-700/80 group transition-all"
            >
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-200 truncate group-hover:text-white transition-colors">
                      {file.filename}
                    </span>
                    {file.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Done
                      </span>
                    )}
                    {file.status === 'processing' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                        <Loader2 className="w-3 h-3 animate-spin" /> Processing
                      </span>
                    )}
                    {file.status === 'failed' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 shrink-0">
                        <AlertCircle className="w-3 h-3" /> Failed
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                    <span>{file.toolUsed}</span>
                    <span>•</span>
                    <span>{formatBytes(file.fileSize)}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {getRelativeTime(file.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {file.status === 'completed' && (
                <button
                  onClick={() => onDownloadFile(file.id, file.filename)}
                  className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-indigo-600 text-slate-300 hover:text-white flex items-center justify-center shrink-0 border border-slate-700 transition-colors"
                  title="Download File"
                >
                  <Download className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentFiles;
