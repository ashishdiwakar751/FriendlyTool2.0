import React, { useState } from 'react';
import { HardDrive, Trash2, CheckCircle2, AlertCircle, Loader2, Sparkles, FileText, Image, Cpu } from 'lucide-react';
import type { StorageOverviewProps } from './profile.interface.js';

export const StorageOverview: React.FC<StorageOverviewProps> = ({
  storage,
  onCleanTempFiles,
  isLoading: externalIsLoading,
}) => {
  const [isCleaning, setIsCleaning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const usedGB = storage ? (storage.usedBytes / 1073741824).toFixed(2) : '4.00';
  const totalGB = storage ? (storage.totalBytes / 1073741824).toFixed(2) : '10.00';
  const percentage = storage?.percentage ?? 40;
  const tempMB = storage ? (storage.tempFilesBytes / 1048576).toFixed(0) : '500';

  const handleCleanClick = async () => {
    setIsCleaning(true);
    setFeedback(null);
    try {
      await onCleanTempFiles();
      setFeedback(`Cleaned ${tempMB} MB of temporary files.`);
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setFeedback('Failed to clean temporary storage.');
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-indigo-500" />
            Cloud Storage Allocation & Usage
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Monitor document storage distribution across tool suites and purge temporary caches.
          </p>
        </div>

        <button
          onClick={handleCleanClick}
          disabled={isCleaning || storage?.tempFilesBytes === 0}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
        >
          {isCleaning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          <span>Purge Temp Cache ({tempMB} MB)</span>
        </button>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Meter */}
      <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {usedGB} GB <span className="text-xs font-normal text-slate-500">used of {totalGB} GB capacity</span>
            </div>
          </div>
          <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
            {percentage}% Used
          </span>
        </div>

        {/* Multi-Color Progress Gauge */}
        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 flex overflow-hidden">
          {storage?.breakdown.map((item, idx) => (
            <div
              key={idx}
              className="h-3 transition-all duration-500"
              style={{
                width: `${item.percentage * (percentage / 100)}%`,
                backgroundColor: item.color,
              }}
              title={`${item.category}: ${(item.bytesUsed / 1073741824).toFixed(2)} GB`}
            />
          ))}
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {storage?.breakdown.map((item, idx) => (
          <div
            key={idx}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-xs font-semibold text-slate-500">{item.count} files</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {item.category}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {(item.bytesUsed / 1073741824).toFixed(2)} GB
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StorageOverview;
