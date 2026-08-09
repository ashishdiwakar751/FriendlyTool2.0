import React from 'react';
import { Clock, CheckCircle2, AlertCircle, FileText, Zap, Eye } from 'lucide-react';
import type { RecentAiJobsProps } from './ai.interface.js';

export const RecentAiJobs: React.FC<RecentAiJobsProps> = ({
  jobs,
  onViewJob,
  isLoading = false,
}) => {
  return (
    <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-4 space-y-3 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-slate-200">Recent AI Execution Jobs</h3>
        </div>
        <span className="text-[11px] text-slate-400 font-mono">{jobs.length} jobs logged</span>
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="p-4 text-center text-xs text-slate-500">Loading recent jobs...</div>
        ) : jobs.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No recent AI jobs executed yet.</div>
        ) : (
          jobs.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 hover:border-slate-700/80 transition-all text-xs group"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">{job.toolName}</span>
                    {job.fileName && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-indigo-300 font-mono truncate">
                        {job.fileName}
                      </span>
                    )}
                  </div>
                  {job.previewText && (
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{job.previewText}</p>
                  )}
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-1">
                    <span>{job.providerId} ({job.modelId})</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5 text-amber-400">
                      <Zap className="w-2.5 h-2.5" />
                      {job.tokensUsed} tokens
                    </span>
                    <span>•</span>
                    <span>{job.processingTimeMs}ms</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {job.status === 'completed' && (
                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 className="w-3 h-3" />
                    Done
                  </span>
                )}
                {job.status === 'processing' && (
                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
                    Processing
                  </span>
                )}
                {job.status === 'failed' && (
                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    <AlertCircle className="w-3 h-3" />
                    Failed
                  </span>
                )}

                {onViewJob && (
                  <button
                    type="button"
                    onClick={() => onViewJob(job)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors opacity-0 group-hover:opacity-100"
                    title="View Job Output"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
