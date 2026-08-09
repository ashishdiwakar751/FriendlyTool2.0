/**
 * History Engine - Types & Enums
 */

export enum HistoryCategory {
  EXECUTION = 'EXECUTION',
  USER_ACTIVITY = 'USER_ACTIVITY',
  AUDIT_TRAIL = 'AUDIT_TRAIL',
  ERROR_LOG = 'ERROR_LOG',
  RETRY = 'RETRY',
  CANCELLATION = 'CANCELLATION',
  PERFORMANCE = 'PERFORMANCE',
}

export enum AuditAction {
  TOOL_EXECUTION = 'TOOL_EXECUTION',
  FILE_UPLOAD = 'FILE_UPLOAD',
  FILE_DOWNLOAD = 'FILE_DOWNLOAD',
  FILE_DELETE = 'FILE_DELETE',
  USER_LOGIN = 'USER_LOGIN',
  USER_LOGOUT = 'USER_LOGOUT',
  SYSTEM_CONFIG_CHANGE = 'SYSTEM_CONFIG_CHANGE',
}

export enum ExportFormat {
  CSV = 'CSV',
  JSON = 'JSON',
  PDF = 'PDF',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export enum HistoryErrorCode {
  RECORD_NOT_FOUND = 'RECORD_NOT_FOUND',
  INVALID_FILTER = 'INVALID_FILTER',
  EXPORT_FAILED = 'EXPORT_FAILED',
  RETENTION_POLICY_ERROR = 'RETENTION_POLICY_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface SortOptions {
  sortBy: string;
  sortOrder: SortOrder;
}

export interface HistoryQueryFilter {
  userId?: string;
  toolId?: string;
  toolName?: string;
  status?: string;
  category?: HistoryCategory;
  startDate?: Date;
  endDate?: Date;
  searchTerm?: string;
  ipAddress?: string;
  hasErrors?: boolean;
}

export interface PaginatedResult<T = unknown> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface RetentionPolicyConfig {
  maxAgeDays: number;
  autoPurge: boolean;
  archiveBeforePurge?: boolean;
  categoriesToRetain?: HistoryCategory[];
}

export interface ExportOptions {
  format: ExportFormat;
  filter?: HistoryQueryFilter;
  fields?: string[];
  includeHeader?: boolean;
  title?: string;
}

export interface HistoryEntryPayload {
  userId?: string;
  toolId?: string;
  fileId?: string;
  toolName: string;
  status: 'completed' | 'failed' | 'pending' | 'processing';
  processingTime?: number;
  downloadCount?: number;
  ipAddress?: string;
  device?: string;
  browser?: string;
  country?: string;
  metadata?: Record<string, unknown>;
}

export class HistoryError extends Error {
  public readonly code: HistoryErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: HistoryErrorCode = HistoryErrorCode.DATABASE_ERROR,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'HistoryError';
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
