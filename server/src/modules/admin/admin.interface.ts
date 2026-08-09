/**
 * Admin Foundation - Interfaces & Contracts
 * Reusable interface definitions for Admin Validation, Admin Service,
 * Provider Registries, Metrics, Analytics, Monitoring, Audit, and Export.
 * Phase 9.1 — Admin Foundation
 */

import type {
  AdminPermission,
  AdminRole,
  AuditFilter,
  AuditRecord,
  ExportColumn,
  ExportFormat,
  ExportOptions,
  ExportResult,
  FilterCondition,
  FilterRule,
  MetricSeries,
  MetricsSummary,
  MetricTimeframe,
  PaginatedResult,
  PaginationMeta,
  PaginationParams,
  PermissionCheckOptions,
  ResourceName,
  SortOptions,
  SortRule,
} from './admin.types.js';

// ==========================================
// Admin Validator Interface
// ==========================================

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface IAdminValidator {
  validateRole(role: unknown): ValidationResult;
  validatePermissions(permissions: unknown): ValidationResult;
  validateFilters(filters: unknown, allowedFields?: string[]): ValidationResult;
  validatePagination(params: unknown): ValidationResult;
  validateSorting(sort: unknown, allowedFields?: string[]): ValidationResult;
}

// ==========================================
// Admin Service Interface (Foundation Only)
// ==========================================

export interface IAdminService {
  validate(
    target: 'role' | 'permission' | 'filter' | 'pagination' | 'sort',
    data: unknown,
    allowedFields?: string[]
  ): ValidationResult;

  checkPermission(
    userRoles: AdminRole[],
    userPermissions: AdminPermission[],
    requiredPermission: AdminPermission,
    options?: PermissionCheckOptions
  ): boolean;

  buildFilter(rules: FilterRule[], allowedFields?: string[]): FilterCondition;

  buildPagination(params: PaginationParams): PaginationMeta;

  buildSort(sortInput: SortOptions | string, allowedFields?: string[]): SortOptions;

  export<T extends Record<string, unknown>>(
    format: ExportFormat,
    data: T[],
    columns: ExportColumn[],
    options?: ExportOptions
  ): Promise<ExportResult> | ExportResult;

  cleanup(): void | Promise<void>;
}

// ==========================================
// Admin Metrics & Analytics Providers
// ==========================================

export interface IAdminMetricsProvider {
  readonly name: string;
  getMetrics(resource: ResourceName, timeframe?: MetricTimeframe): Promise<MetricsSummary[]> | MetricsSummary[];
  getSeries(metricKey: string, timeframe?: MetricTimeframe): Promise<MetricSeries> | MetricSeries;
}

export interface IAdminAnalyticsProvider {
  readonly name: string;
  getAnalytics(resource: ResourceName, options?: Record<string, unknown>): Promise<Record<string, unknown>> | Record<string, unknown>;
}

export interface IAdminMonitoringProvider {
  readonly name: string;
  getHealth(): Promise<{ status: 'healthy' | 'degraded' | 'unhealthy'; details?: Record<string, unknown> }>;
  getSystemStatus(): Promise<Record<string, unknown>>;
}

// ==========================================
// Admin Export & Audit Providers
// ==========================================

export interface IAdminExportProvider {
  readonly format: ExportFormat;
  generate<T extends Record<string, unknown>>(
    data: T[],
    columns: ExportColumn[],
    options?: ExportOptions
  ): Promise<ExportResult> | ExportResult;
}

export interface IAdminAuditProvider {
  recordAudit(record: Omit<AuditRecord, 'id' | 'timestamp'>): Promise<AuditRecord> | AuditRecord;
  queryAudit(filter: AuditFilter, pagination?: PaginationParams): Promise<PaginatedResult<AuditRecord>> | PaginatedResult<AuditRecord>;
}

// ==========================================
// Admin Factory Interface
// ==========================================

export interface IAdminFactory {
  registerAdminService(service: IAdminService): void;
  getAdminService(): IAdminService;

  registerMetricsProvider(provider: IAdminMetricsProvider): void;
  getMetricsProvider(name: string): IAdminMetricsProvider | undefined;
  listMetricsProviders(): string[];

  registerAnalyticsProvider(provider: IAdminAnalyticsProvider): void;
  getAnalyticsProvider(name: string): IAdminAnalyticsProvider | undefined;
  listAnalyticsProviders(): string[];

  registerMonitoringProvider(provider: IAdminMonitoringProvider): void;
  getMonitoringProvider(name: string): IAdminMonitoringProvider | undefined;
  listMonitoringProviders(): string[];

  registerExportProvider(provider: IAdminExportProvider): void;
  getExportProvider(format: ExportFormat): IAdminExportProvider | undefined;

  reset(): void;
}
