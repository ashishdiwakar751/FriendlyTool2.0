import React from 'react';
import { Clock, Download, Image as ImageIcon, ArrowRight } from 'lucide-react';
import type { RecentImageFilesProps } from './image.interface.js';
import { appFoundationService } from '../../services/app.service.js';

export const RecentImageFiles: React.FC<RecentImageFilesProps> = ({
  files,
  onDownload,
  onViewAll,
  isLoading = false,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (isoString: string): string => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  return (
    <div className={`p-6 rounded-3xl border mb-8 transition-colors ${
      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-700/30">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-500">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Recent Image Edits
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Your processed image history
            </p>
          </div>
        </div>

        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-xs font-semibold text-emerald-500 hover:text-emerald-600 flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="pt-4">
        {isLoading ? (
          <div className="space-y-3 py-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-800/40 animate-pulse" />
            ))}
          </div>
        ) : files.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <ImageIcon className="w-8 h-8 text-slate-500 mx-auto opacity-50" />
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              No recent image processing operations yet.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {files.map((item) => (
              <div
                key={item.id}
                className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                  isDark ? 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/80' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      className="w-8 h-8 rounded-lg object-cover border border-slate-700/30 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h4 className={`text-xs font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {item.fileName}
                    </h4>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                      <span className="font-semibold text-emerald-500">{item.toolName}</span>
                      <span>•</span>
                      <span>{formatFileSize(item.fileSize)}</span>
                      <span>•</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onDownload(item.downloadUrl, item.fileName)}
                  className={`p-2 rounded-lg border transition-all ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  title="Download Image"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentImageFiles;
