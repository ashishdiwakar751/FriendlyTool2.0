/**
 * History Engine - Interfaces & Contracts
 */

import {
  HistoryQueryFilter,
  PaginationOptions,
  SortOptions,
  PaginatedResult,
  RetentionPolicyConfig,
  ExportOptions,
  HistoryEntryPayload,
  ExportFormat,
} from './history.types.js';

export interface IHistoryRecord {
  id: string;
  userId?: string;
  toolId?: string;
  fileId?: string;
  toolName: string;
  status: string;
  processingTime: number;
  downloadCount: number;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IHistoryExportFormatter {
  readonly format: ExportFormat;
  formatData(data: Record<string, unknown>[], options?: ExportOptions): Promise<Buffer | string> | Buffer | string;
}

export interface IHistoryRetentionManager {
  applyPolicy(config: RetentionPolicyConfig): Promise<{ purgedCount: number; archivedCount: number }>;
  getPolicy(): RetentionPolicyConfig;
}

export interface IHistoryService {
  recordExecution(payload: HistoryEntryPayload): Promise<IHistoryRecord>;
  recordActivity(
    userId: string | null,
    action: string,
    ip: string,
    details?: Record<string, unknown>,
  ): Promise<void>;
  queryHistory(
    filter?: HistoryQueryFilter,
    pagination?: Partial<PaginationOptions>,
    sort?: Partial<SortOptions>,
  ): Promise<PaginatedResult<IHistoryRecord>>;
  getUserTimeline(
    userId: string,
    pagination?: Partial<PaginationOptions>,
  ): Promise<PaginatedResult<Record<string, unknown>>>;
  getToolUsageMetrics(
    toolId?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<{
    totalExecutions: number;
    successRate: number;
    avgProcessingTimeMs: number;
    failedCount: number;
  }>;
  applyRetentionPolicy(
    config: RetentionPolicyConfig,
  ): Promise<{ purgedCount: number; archivedCount: number }>;
  exportHistory(options: ExportOptions): Promise<Buffer | string>;
}
