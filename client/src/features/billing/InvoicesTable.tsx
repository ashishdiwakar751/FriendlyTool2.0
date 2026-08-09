/**
 * Phase 11.5 — Billing UI
 * Invoices Table Component
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Search, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import type { InvoicesTableProps } from './billing.interface.js';

export const InvoicesTable: React.FC<InvoicesTableProps> = ({
  invoices,
  onDownloadInvoice,
  isLoading = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredInvoices = invoices.filter((inv) =>
    inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header with Search */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" />
            Invoice History
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            View and download official tax invoices and receipts for accounting.
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search invoice #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs font-medium rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <th className="p-4">Invoice #</th>
              <th className="p-4">Date</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Payment Method</th>
              <th className="p-4">Provider</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400">
                  No invoices found.
                </td>
              </tr>
            ) : (
              filteredInvoices.map((invoice) => {
                return (
                  <tr
                    key={invoice.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="p-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {invoice.invoiceNumber}
                    </td>
                    <td className="p-4 text-xs">
                      {new Date(invoice.issueDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-4 font-semibold text-slate-900 dark:text-slate-100">
                      ${invoice.amount.toFixed(2)} {invoice.currency}
                    </td>
                    <td className="p-4 text-xs text-slate-500 dark:text-slate-400">
                      {invoice.paymentMethodSummary}
                    </td>
                    <td className="p-4 text-xs font-semibold uppercase">
                      {invoice.provider}
                    </td>
                    <td className="p-4">
                      {invoice.status === 'paid' && (
                        <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-300 dark:border-emerald-800">
                          Paid
                        </span>
                      )}
                      {invoice.status === 'pending' && (
                        <span className="px-2.5 py-0.5 text-xs font-semibold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-full border border-amber-300 dark:border-amber-800">
                          Pending
                        </span>
                      )}
                      {invoice.status === 'failed' && (
                        <span className="px-2.5 py-0.5 text-xs font-semibold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-full border border-rose-300 dark:border-rose-800">
                          Failed
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => onDownloadInvoice(invoice)}
                        disabled={isLoading}
                        className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
