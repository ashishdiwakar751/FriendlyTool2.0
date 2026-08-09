/**
 * Admin Panel UI - Tool Analytics Page
 * Detailed execution counts, failure rates, provider metrics, and processing speeds.
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState, useEffect } from 'react';
import { Download, Wrench, Sparkles, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { ChartCard } from './ChartCard.js';
import { DataTable, ColumnDef } from './DataTable.js';
import { FilterBar } from './FilterBar.js';
import { ExportDialog } from './ExportDialog.js';
import { adminService } from './admin.service.js';
import type { ToolUsageMetric, ExportOptions } from './admin.types.js';

export const ToolAnalyticsPage: React.FC = () => {
  const [toolMetrics, setToolMetrics] = useState<ToolUsageMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const metrics = await adminService.getToolAnalytics();
        setToolMetrics(metrics);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const filteredMetrics = toolMetrics.filter((m) => {
    const matchesQuery = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.toolId.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === 'all' || m.category === categoryFilter;
    return matchesQuery && matchesCat;
  });

  const columns: ColumnDef<ToolUsageMetric>[] = [
    {
      key: 'name',
      header: 'Tool Name',
      sortable: true,
      accessor: (row) => (
        <div>
          <div className="font-semibold text-white">{row.name}</div>
          <div className="text-[10px] text-slate-500 font-mono">{row.toolId}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      accessor: (row) => (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 uppercase tracking-wider">
          {row.category}
        </span>
      ),
    },
    {
      key: 'totalExecutions',
      header: 'Executions',
      sortable: true,
      accessor: (row) => <span className="font-semibold text-indigo-400">{row.totalExecutions.toLocaleString()}</span>,
    },
    {
      key: 'successRate',
      header: 'Success Rate',
      sortable: true,
      accessor: (row) => {
        const rate = Math.round((row.successfulExecutions / row.totalExecutions) * 100);
        return (
          <span className={`font-semibold text-xs ${rate >= 98 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {rate}%
          </span>
        );
      },
    },
    {
      key: 'avgDurationMs',
      header: 'Avg Duration',
      sortable: true,
      accessor: (row) => <span className="font-mono text-xs text-slate-300">{row.avgDurationMs} ms</span>,
    },
    {
      key: 'dataProcessedMB',
      header: 'Data Processed',
      sortable: true,
      accessor: (row) => <span className="font-mono text-xs text-slate-300">{(row.dataProcessedMB / 1024).toFixed(1)} GB</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Tool Analytics & Performance</h1>
          <p className="text-xs text-slate-400 mt-1">Monitor tool execution volume, success rates, latency, and data throughput</p>
        </div>

        <button
          onClick={() => setIsExportOpen(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Export Analytics
        </button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search tools by name or ID..."
        filters={[
          {
            key: 'category',
            label: 'Category',
            value: categoryFilter,
            options: [
              { label: 'PDF Tools', value: 'pdf' },
              { label: 'Image Tools', value: 'image' },
              { label: 'AI Chat', value: 'ai' },
              { label: 'OCR Pipeline', value: 'ocr' },
              { label: 'Summarization', value: 'summarization' },
              { label: 'Translation', value: 'translation' },
            ],
          },
        ]}
        onFilterChange={(key, val) => {
          if (key === 'category') setCategoryFilter(val);
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setCategoryFilter('all');
        }}
      />

      {/* Chart Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Tool Usage Volume Comparison"
          subtitle="Total executions per tool"
          type="bar"
          data={filteredMetrics.map((m) => ({ label: m.name, value: m.totalExecutions }))}
          color="#6366f1"
        />

        <ChartCard
          title="Average Processing Speed (ms)"
          subtitle="Lower latency indicates faster completion time"
          type="composed"
          data={filteredMetrics.map((m) => ({ label: m.name, value: m.avgDurationMs }))}
          color="#3b82f6"
        />
      </div>

      {/* Analytics Data Table */}
      <DataTable columns={columns} data={filteredMetrics} keyExtractor={(m) => m.toolId} isLoading={isLoading} />

      {/* Export Dialog Modal */}
      <ExportDialog
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        defaultFileName="friendlytool_tool_analytics_report"
        availableColumns={[
          { key: 'name', label: 'Tool Name' },
          { key: 'category', label: 'Category' },
          { key: 'totalExecutions', label: 'Total Executions' },
          { key: 'successfulExecutions', label: 'Successful Executions' },
          { key: 'failedExecutions', label: 'Failed Executions' },
          { key: 'avgDurationMs', label: 'Avg Latency (ms)' },
          { key: 'dataProcessedMB', label: 'Data Processed (MB)' },
        ]}
        onConfirmExport={(options: ExportOptions) => {
          adminService.exportData(filteredMetrics as any, options);
        }}
      />
    </div>
  );
};

export default ToolAnalyticsPage;
