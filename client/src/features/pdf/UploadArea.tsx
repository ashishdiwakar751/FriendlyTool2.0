import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, FileText, CheckCircle2, Shield } from 'lucide-react';
import type { UploadAreaProps } from './pdf.interface.js';
import { appFoundationService } from '../../services/app.service.js';

export const UploadArea: React.FC<UploadAreaProps> = ({
  onFilesSelected,
  acceptedFormats = ['.pdf'],
  maxFiles = 20,
  maxSizeMB = 100,
  multiple = true,
  isUploading = false,
  disabled = false,
  title = 'Drop your PDF files here',
  subtitle = 'or click to browse from your computer',
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = appFoundationService.getTheme() === 'dark';

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isUploading) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (disabled || isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files).slice(0, maxFiles);
      onFilesSelected(droppedFiles);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files).slice(0, maxFiles);
      onFilesSelected(selectedFiles);
      // Reset input so the same file can be re-selected
      e.target.value = '';
    }
  };

  const triggerSelect = () => {
    if (!disabled && !isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        multiple={multiple}
        accept={acceptedFormats.join(',')}
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      <motion.div
        whileHover={!disabled && !isUploading ? { scale: 1.005 } : {}}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerSelect}
        className={`relative p-8 sm:p-12 rounded-3xl border-2 border-dashed text-center cursor-pointer transition-all ${
          isDragOver
            ? 'border-rose-500 bg-rose-500/10 scale-[1.01]'
            : isDark
            ? 'border-slate-700 bg-slate-900/50 hover:border-rose-500/50 hover:bg-slate-900'
            : 'border-slate-300 bg-slate-50/80 hover:border-rose-500/50 hover:bg-white'
        } ${disabled || isUploading ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <div className="flex flex-col items-center justify-center space-y-4">
          {/* Animated Icon Container */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-500 via-red-500 to-amber-500 p-0.5 shadow-xl shadow-rose-500/20">
            <div className={`w-full h-full rounded-2xl flex items-center justify-center ${
              isDark ? 'bg-slate-900' : 'bg-white'
            }`}>
              <UploadCloud className="w-8 h-8 text-rose-500 animate-bounce" />
            </div>
          </div>

          <div className="space-y-1 max-w-sm">
            <h4 className={`text-base font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {title}
            </h4>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {subtitle}
            </p>
          </div>

          {/* Supported Formats Badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {acceptedFormats.map((fmt) => (
              <span
                key={fmt}
                className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full border ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-700 shadow-sm'
                }`}
              >
                {fmt}
              </span>
            ))}
            <span className={`text-[10px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Up to {maxFiles} files (Max {maxSizeMB}MB each)
            </span>
          </div>

          {/* Security Guarantee Note */}
          <div className={`flex items-center space-x-1.5 text-[11px] pt-4 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            <Shield className="w-3.5 h-3.5 text-emerald-500" />
            <span>Files are encrypted with TLS 1.3 and auto-deleted after 2 hours.</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default UploadArea;
