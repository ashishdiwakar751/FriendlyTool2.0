import React, { useRef, useState } from 'react';
import { Upload, FileText, Image as ImageIcon, X, CheckCircle2, AlertCircle } from 'lucide-react';
import type { UploadAreaProps } from './ai.interface.js';

export const UploadArea: React.FC<UploadAreaProps> = ({
  onFilesSelected,
  acceptedFormats = ['.pdf', '.png', '.jpg', '.jpeg', '.txt', '.docx'],
  maxFiles = 5,
  multiple = true,
  isUploading = false,
  disabled = false,
  title = 'Upload Files for AI Processing',
  subtitle = 'Drag & drop PDF documents, images, or text files here',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (files: FileList | File[]) => {
    setError(null);
    const fileList = Array.from(files);

    if (fileList.length === 0) return;

    if (!multiple && fileList.length > 1) {
      setError('Only a single file can be uploaded for this tool.');
      return;
    }

    if (selectedFiles.length + fileList.length > maxFiles) {
      setError(`Maximum ${maxFiles} files allowed.`);
      return;
    }

    const updated = [...selectedFiles, ...fileList].slice(0, maxFiles);
    setSelectedFiles(updated);
    onFilesSelected(updated);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || isUploading) return;
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const removeFile = (index: number) => {
    const updated = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updated);
    onFilesSelected(updated);
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['png', 'jpg', 'jpeg', 'webp'].includes(ext || '')) {
      return <ImageIcon className="w-5 h-5 text-purple-400" />;
    }
    return <FileText className="w-5 h-5 text-indigo-400" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-3">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
          isDragOver
            ? 'border-indigo-500 bg-indigo-500/10 scale-[0.99]'
            : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-800/40'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={acceptedFormats.join(',')}
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
          className="hidden"
          disabled={disabled || isUploading}
        />

        <div className="flex flex-col items-center justify-center space-y-2">
          <div className="p-3 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Upload className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-200">{title}</h4>
            <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
            {acceptedFormats.map((fmt) => (
              <span
                key={fmt}
                className="px-2 py-0.5 text-[10px] font-mono font-medium rounded-full bg-slate-800 text-slate-400 border border-slate-700"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Selected Files Queue */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Selected Documents ({selectedFiles.length})</span>
            <button
              type="button"
              onClick={() => {
                setSelectedFiles([]);
                onFilesSelected([]);
              }}
              className="text-rose-400 hover:underline text-[11px]"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {selectedFiles.map((file, idx) => (
              <div
                key={`${file.name}_${idx}`}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  {getFileIcon(file.name)}
                  <div className="truncate">
                    <p className="font-medium text-slate-200 truncate">{file.name}</p>
                    <p className="text-[10px] text-slate-400">{formatFileSize(file.size)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(idx);
                    }}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
