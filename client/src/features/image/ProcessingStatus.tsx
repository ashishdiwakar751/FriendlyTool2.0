import React from 'react';
import { motion } from 'framer-motion';
import { XCircle, ShieldAlert, Sparkles, Cpu } from 'lucide-react';
import type { ProcessingStatusProps } from './image.interface.js';
import { appFoundationService } from '../../services/app.service.js';

export const ProcessingStatus: React.FC<ProcessingStatusProps> = ({
  progress,
  onCancel,
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  if (!progress) return null;

  return (
    <div className={`p-8 rounded-3xl border mb-8 transition-colors text-center ${
      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xl'
    }`}>
      <div className="max-w-md mx-auto space-y-6">
        {/* Animated Processing Icon */}
        <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
            className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 p-1 opacity-75 blur-sm"
          />
          <div className={`relative w-full h-full rounded-full flex items-center justify-center border-2 ${
            isDark ? 'bg-slate-900 border-slate-700 text-emerald-500' : 'bg-white border-slate-200 text-emerald-500'
          }`}>
            {progress.stage === 'optimizing' || progress.stage === 'processing' ? (
              <Sparkles className="w-8 h-8 animate-pulse" />
            ) : (
              <Cpu className="w-8 h-8 animate-bounce" />
            )}
          </div>
        </div>

        {/* Status Text */}
        <div className="space-y-1">
          <h3 className={`text-lg font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            {progress.message || 'Processing your image...'}
          </h3>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Stage: <span className="font-semibold capitalize text-emerald-500">{progress.stage}</span>
            {progress.estimatedTimeRemainingSec !== undefined && (
              <span> • ~{progress.estimatedTimeRemainingSec}s remaining</span>
            )}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Processing Progress</span>
            <span className="text-emerald-500">{progress.progress}%</span>
          </div>

          <div className={`w-full h-3 rounded-full overflow-hidden p-0.5 ${
            isDark ? 'bg-slate-800' : 'bg-slate-100'
          }`}>
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"
              initial={{ width: '0%' }}
              animate={{ width: `${progress.progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Information warning badge */}
        <div className={`flex items-center justify-center space-x-2 text-[11px] p-2.5 rounded-xl border ${
          isDark ? 'bg-slate-800/40 border-slate-700/50 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}>
          <ShieldAlert className="w-3.5 h-3.5 text-teal-500 shrink-0" />
          <span>GPU AI models processing image. Do not reload tab.</span>
        </div>

        {/* Cancel Button */}
        {onCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10 flex items-center justify-center space-x-1.5 mx-auto transition-colors"
          >
            <XCircle className="w-4 h-4" />
            <span>Cancel Job</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProcessingStatus;
