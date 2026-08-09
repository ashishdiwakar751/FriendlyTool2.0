/**
 * Admin Panel UI - Feedback Moderation Page
 * User feedback reviews, status updates, sentiment ratings, moderation notes.
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, Star, CheckCircle, Trash2, Clock, Check, MessageCircle } from 'lucide-react';
import { FilterBar } from './FilterBar.js';
import { DataTable, ColumnDef } from './DataTable.js';
import { adminService } from './admin.service.js';
import type { FeedbackItem, FeedbackStatus } from './admin.types.js';

export const FeedbackPage: React.FC = () => {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const loadFeedback = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getFeedback({
        status: statusFilter as any,
        category: categoryFilter as any,
      });
      setFeedback(res.items);
    } catch {
      // Ignore fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, [statusFilter, categoryFilter]);

  const handleUpdateStatus = async (id: string, status: FeedbackStatus) => {
    await adminService.updateFeedbackStatus(id, { status });
    loadFeedback();
  };

  const handleDeleteFeedback = async (id: string) => {
    if (confirm('Delete this feedback entry?')) {
      await adminService.deleteFeedback(id);
      loadFeedback();
    }
  };

  const columns: ColumnDef<FeedbackItem>[] = [
    {
      key: 'user',
      header: 'Submitted By',
      accessor: (row) => (
        <div>
          <div className="font-semibold text-white">{row.userName || 'Anonymous User'}</div>
          <div className="text-xs text-slate-400">{row.userEmail || 'No email provided'}</div>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      sortable: true,
      accessor: (row) => (
        <div className="flex items-center gap-0.5 text-amber-400">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-3.5 h-3.5 ${i < row.rating ? 'fill-amber-400' : 'text-slate-700'}`} />
          ))}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      accessor: (row) => (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 uppercase">
          {row.category}
        </span>
      ),
    },
    {
      key: 'message',
      header: 'Message & Feedback',
      accessor: (row) => <p className="text-xs text-slate-300 max-w-md line-clamp-2">{row.message}</p>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      accessor: (row) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
            row.status === 'resolved'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : row.status === 'reviewed'
              ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          {row.status !== 'resolved' && (
            <button
              onClick={() => handleUpdateStatus(row.id, 'resolved')}
              className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              title="Mark Resolved"
            >
              <Check className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => handleDeleteFeedback(row.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Delete Feedback"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Feedback Moderation</h1>
          <p className="text-xs text-slate-400 mt-1">Review user submissions, feature requests, and bug reports</p>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: [
              { label: 'Pending', value: 'pending' },
              { label: 'Reviewed', value: 'reviewed' },
              { label: 'Resolved', value: 'resolved' },
            ],
          },
          {
            key: 'category',
            label: 'Category',
            value: categoryFilter,
            options: [
              { label: 'Bug Report', value: 'bug' },
              { label: 'Feature Request', value: 'feature' },
              { label: 'UI / UX', value: 'ui' },
              { label: 'Performance', value: 'performance' },
            ],
          },
        ]}
        onFilterChange={(key, val) => {
          if (key === 'status') setStatusFilter(val);
          if (key === 'category') setCategoryFilter(val);
        }}
        onResetFilters={() => {
          setStatusFilter('all');
          setCategoryFilter('all');
        }}
      />

      {/* Table View */}
      <DataTable columns={columns} data={feedback} keyExtractor={(f) => f.id} isLoading={isLoading} />
    </div>
  );
};

export default FeedbackPage;
