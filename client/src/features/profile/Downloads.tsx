import React, { useState, useEffect } from 'react';
import { Download, Search, Trash2, FileText, CheckCircle2, Loader2 } from 'lucide-react';
import type { DownloadsProps } from './profile.interface.js';
import type { DownloadHistoryItem } from './profile.types.js';
import { profileService } from './profile.service.js';

export const Downloads: React.FC<DownloadsProps> = ({
  onFetchDownloads,
  onDeleteDownload,
  onClearHistory,
  isLoading: externalIsLoading,
}) => {
  const [downloads, setDownloads] = useState<DownloadHistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (onFetchDownloads) {
        const res = await onFetchDownloads({ search });
        setDownloads(res.items);
      } else {
        const res = await profileService.getDownloadHistory({ search });
        setDownloads(res.items);
      }
    } catch {
      // Handled
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const handleDeleteItem = async (id: string) => {
    setDeletingId(id);
    try {
      if (onDeleteDownload) {
        await onDeleteDownload(id);
      } else {
        await profileService.deleteDownloadItem(id);
      }
      setDownloads(downloads.filter((d) => d.id !== id));
    } catch {
      // Handled
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all download history?')) return;
    try {
      if (onClearHistory) {
        await onClearHistory();
      } else {
        await profileService.clearDownloadHistory();
      }
      setDownloads([]);
    } catch {
      // Handled
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Download className="w-5 h-5 text-indigo-500" />
            Processed File Downloads History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Access, re-download, or manage your recent output files.
          </p>
        </div>

        {downloads.length > 0 && (
          <button
            onClick={handleClearAll}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-red-50 text-slate-600 dark:text-slate-300 hover:text-red-600 text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by file name or tool..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Downloads List */}
      <div className="space-y-3">
        {downloads.map((file) => (
          <div
            key={file.id}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-sm">
                  {file.fileName}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span>{(file.fileSize / 1048576).toFixed(2)} MB</span>
                  <span>•</span>
                  <span>{file.toolUsed}</span>
                  <span>•</span>
                  <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <a
                href={file.downloadUrl}
                download
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Re-Download</span>
              </a>
              <button
                onClick={() => handleDeleteItem(file.id)}
                disabled={deletingId === file.id}
                className="p-2 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                title="Remove Entry"
              >
                {deletingId === file.id ? (
                  <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Downloads;
