/**
 * Admin Panel UI - ExportDialog Component
 * Modal for selecting CSV, Excel, PDF, or JSON data formats and columns.
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, FileSpreadsheet, FileCode, FileText, CheckCircle2 } from 'lucide-react';
import type { ExportFormat, ExportOptions } from './admin.types.js';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExport: (options: ExportOptions) => void;
  title?: string;
  defaultFileName?: string;
  availableColumns?: { key: string; label: string }[];
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  isOpen,
  onClose,
  onConfirmExport,
  title = 'Export Admin Data',
  defaultFileName = 'admin_report',
  availableColumns = [],
}) => {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [fileName, setFileName] = useState(defaultFileName);
  const [selectedCols, setSelectedCols] = useState<string[]>(
    availableColumns.map((c) => c.key)
  );

  if (!isOpen) return null;

  const toggleColumn = (key: string) => {
    if (selectedCols.includes(key)) {
      setSelectedCols(selectedCols.filter((k) => k !== key));
    } else {
      setSelectedCols([...selectedCols, key]);
    }
  };

  const handleExport = () => {
    onConfirmExport({
      fileName,
      format,
      selectedColumns: selectedCols.length > 0 ? selectedCols : undefined,
    });
    onClose();
  };

  const formatOptions: { id: ExportFormat; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'csv', label: 'CSV File (.csv)', icon: FileText },
    { id: 'excel', label: 'Excel Spreadsheet (.xlsx)', icon: FileSpreadsheet },
    { id: 'json', label: 'JSON Data (.json)', icon: FileCode },
    { id: 'pdf', label: 'PDF Document (.pdf)', icon: FileText },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
        />

        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl w-full max-w-md z-10 text-slate-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Download className="w-5 h-5 text-indigo-400" />
              {title}
            </h3>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="py-4 space-y-4">
            {/* File Name Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">File Name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Format Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Export Format</label>
              <div className="grid grid-cols-2 gap-2">
                {formatOptions.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = format === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setFormat(opt.id)}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-indigo-600/20 border-indigo-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Column Selector */}
            {availableColumns.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Select Columns</label>
                <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-950/60 border border-slate-800 rounded-xl">
                  {availableColumns.map((col) => (
                    <label key={col.key} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer hover:text-white">
                      <input
                        type="checkbox"
                        checked={selectedCols.includes(col.key)}
                        onChange={() => toggleColumn(col.key)}
                        className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-0"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dialog Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-indigo-600/30"
            >
              <Download className="w-4 h-4" /> Export Data
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
