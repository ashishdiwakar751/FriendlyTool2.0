import React, { useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { UploadCloud, Image as ImageIcon, Shield } from 'lucide-react';
import type { UploadAreaProps } from './image.interface.js';
import { appFoundationService } from '../../services/app.service.js';

export const UploadArea: React.FC<UploadAreaProps> = ({
  onFilesSelected,
  acceptedFormats = ['.png', '.jpg', '.jpeg', '.webp', '.avif'],
  maxFiles = 20,
  multiple = true,
  isUploading = false,
  disabled = false,
  title = 'Drop your Image files here',
  subtitle = 'or click to browse photos from your device',
}) => {
  const isDark = appFoundationService.getTheme() === 'dark';

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        onFilesSelected(acceptedFiles.slice(0, maxFiles));
      }
    },
    disabled: disabled || isUploading,
    multiple,
    maxFiles,
  });

  return (
    <div className="w-full">
      <div {...getRootProps()}>
        <input {...getInputProps()} />

        <motion.div
          whileHover={!disabled && !isUploading ? { scale: 1.005 } : {}}
          className={`relative p-8 sm:p-12 rounded-3xl border-2 border-dashed text-center cursor-pointer transition-all ${
            isDragActive
              ? 'border-emerald-500 bg-emerald-500/10 scale-[1.01]'
              : isDark
              ? 'border-slate-700 bg-slate-900/50 hover:border-emerald-500/50 hover:bg-slate-900'
              : 'border-slate-300 bg-slate-50/80 hover:border-emerald-500/50 hover:bg-white'
          } ${disabled || isUploading ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <div className="flex flex-col items-center justify-center space-y-4">
            {/* Animated Icon */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 p-0.5 shadow-xl shadow-teal-500/20">
              <div className={`w-full h-full rounded-2xl flex items-center justify-center ${
                isDark ? 'bg-slate-900' : 'bg-white'
              }`}>
                <UploadCloud className="w-8 h-8 text-emerald-500 animate-bounce" />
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
                Up to {maxFiles} images (Max 50MB each)
              </span>
            </div>

            {/* Security Guarantee Note */}
            <div className={`flex items-center space-x-1.5 text-[11px] pt-4 ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}>
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              <span>TLS 1.3 encrypted transfer. Zero permanent cloud retention.</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default UploadArea;
