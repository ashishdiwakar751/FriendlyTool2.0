/**
 * Admin Panel UI - Audit Logs Page
 * Stream audit logs, severity level filtering, JSON inspect modal, log export.
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Download, Eye, Terminal, Filter, RefreshCw, X } from 'lucide-react';
import { FilterBar } from './FilterBar.js';
import { DataTable, ColumnDef } from './DataTable.js';
import { ExportDialog } from './ExportDialog.js';
import { adminService } from './admin.service.js';
import type { AdminAuditLog, LogSeverity, ExportOptions } from './admin.types.js';

export const LogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Selected Log Detail Modal
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null);

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getAuditLogs({
        search: searchQuery,
        severity: severityFilter as any,
      });
      setLogs(res.logs);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [searchQuery, severityFilter]);

  const columns: ColumnDef<AdminAuditLog>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortable: true,
      accessor: (row) => <span className="font-mono text-xs text-slate-400">{new Date(row.timestamp).toLocaleString()}</span>,
    },
    {
      key: 'action',
      header: 'Event Action',
      sortable: true,
      accessor: (row) => (
        <span className="font-bold text-white text-xs tracking-wider uppercase font-mono">
          {row.action.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'actorEmail',
      header: 'Actor',
      sortable: true,
      accessor: (row) => (
        <div>
          <div className="text-xs font-semibold text-slate-200">{row.actorEmail}</div>
          <div className="text-[10px] text-slate-500 font-mono">{row.ipAddress}</div>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      sortable: true,
      accessor: (row) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            row.severity === 'security'
              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              : row.severity === 'error'
              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
              : row.severity === 'warn'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
          }`}
        >
          {row.severity}
        </span>
      ),
    },
    {
      key: 'resource',
      header: 'Resource',
      sortable: true,
      accessor: (row) => <span className="text-xs font-semibold text-slate-400 uppercase">{row.resource}</span>,
    },
    {
      key: 'inspect',
      header: 'Payload',
      accessor: (row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedLog(row);
          }}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs"
        >
          <Eye className="w-4 h-4 text-indigo-400" /> Inspect
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Security & Audit Logs</h1>
          <p className="text-xs text-slate-400 mt-1">Immutable system audit trial, admin actions, and security event log stream</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExportOpen(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export Logs
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search audit logs by action or actor email..."
        filters={[
          {
            key: 'severity',
            label: 'Severity',
            value: severityFilter,
            options: [
              { label: 'Security', value: 'security' },
              { label: 'Error', value: 'error' },
              { label: 'Warning', value: 'warn' },
              { label: 'Info', value: 'info' },
            ],
          },
        ]}
        onFilterChange={(key, val) => {
          if (key === 'severity') setSeverityFilter(val);
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setSeverityFilter('all');
        }}
      />

      {/* Logs Table */}
      <DataTable columns={columns} data={logs} keyExtractor={(l) => l.id} isLoading={isLoading} />

      {/* Export Modal */}
      <ExportDialog
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        defaultFileName="friendlytool_audit_logs"
        availableColumns={[
          { key: 'timestamp', label: 'Timestamp' },
          { key: 'action', label: 'Action' },
          { key: 'actorEmail', label: 'Actor Email' },
          { key: 'severity', label: 'Severity' },
          { key: 'resource', label: 'Resource' },
          { key: 'ipAddress', label: 'IP Address' },
        ]}
        onConfirmExport={(options: ExportOptions) => {
          adminService.exportData(logs as any, options);
        }}
      />

      {/* Inspect Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-indigo-400" /> Log Payload Inspector ({selectedLog.id})
              </h3>
              <button onClick={() => setSelectedLog(null)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-indigo-300 overflow-x-auto max-h-64">
              <pre>{JSON.stringify(selectedLog, null, 2)}</pre>
            </div>
            <div className="flex justify-end">
              <button onClick={() => setSelectedLog(null)} className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogsPage;
