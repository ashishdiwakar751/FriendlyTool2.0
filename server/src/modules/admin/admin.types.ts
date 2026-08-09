/**
 * Admin Foundation - Types & Definitions
 * Core reusable type definitions for RBAC, permissions, audit, metrics,
 * dashboard abstractions, pagination, filtering, sorting, and export support.
 * Phase 9.1 — Admin Foundation
 */

// ==========================================
// Admin Role & RBAC Types
// ==========================================

export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'analyst'
  | 'support'
  | 'auditor'
  | (string & {});

export type PermissionAction =
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'manage'
  | 'export'
  | 'execute'
  | (string & {});

export type ResourceName =
  | 'dashboard'
  | 'users'
  | 'tools'
  | 'files'
  | 'logs'
  | 'feedback'
  | 'settings'
  | 'monitoring'
  | 'audit'
  | 'analytics'
  | (string & {});

export type AdminPermission = `${ResourceName}:${PermissionAction}` | 'admin:all' | (string & {});

export interface RolePermissionMap {
  role: AdminRole;
  description: string;
  permissions: AdminPermission[];
  inherits?: AdminRole[];
}

export interface UserRoleAssignment {
  userId: string;
  roles: AdminRole[];
  customPermissions?: AdminPermission[];
  deniedPermissions?: AdminPermission[];
  assignedAt: Date | string;
  assignedBy?: string;
}

export interface PermissionCheckOptions {
  requireAll?: boolean;
  strictScope?: boolean;
  context?: Record<string, unknown>;
}

export interface AccessControlResult {
  granted: boolean;
  role: AdminRole | 'none';
  requiredPermission: AdminPermission;
  reason?: string;
}

// ==========================================
// Audit Abstractions
// ==========================================

export type AuditLogLevel = 'info' | 'warn' | 'error' | 'security';

export type AuditEventType =
  | 'user_login'
  | 'user_logout'
  | 'role_change'
  | 'permission_update'
  | 'setting_change'
  | 'file_delete'
  | 'tool_execute'
  | 'export_data'
  | 'system_config'
  | (string & {});

export interface AuditRecord {
  id: string;
  timestamp: Date | string;
  actorId: string;
  actorEmail?: string;
  actorRole?: AdminRole;
  eventType: AuditEventType;
  level: AuditLogLevel;
  resource: ResourceName;
  action: PermissionAction;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditFilter {
  actorId?: string;
  eventType?: AuditEventType;
  level?: AuditLogLevel;
  resource?: ResourceName;
  startDate?: Date | string;
  endDate?: Date | string;
}

// ==========================================
// Metrics & Analytics Abstractions
// ==========================================

export type MetricType = 'counter' | 'gauge' | 'histogram' | 'summary';

export type MetricTimeframe = '1h' | '24h' | '7d' | '30d' | '90d' | 'custom' | (string & {});

export interface MetricPoint {
  timestamp: Date | string;
  value: number;
  label?: string;
  tags?: Record<string, string>;
}

export interface MetricSeries {
  name: string;
  metricType: MetricType;
  unit?: string;
  points: MetricPoint[];
}

export interface MetricsSummary {
  metricName: string;
  timeframe: MetricTimeframe;
  currentValue: number;
  previousValue?: number;
  changePercentage?: number;
  trend?: 'up' | 'down' | 'stable';
  series?: MetricSeries;
}

// ==========================================
// Dashboard Abstractions
// ==========================================

export type DashboardWidgetType = 'card' | 'chart' | 'table' | 'stat' | 'feed' | 'gauge';

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  type: DashboardWidgetType;
  resource: ResourceName;
  metricKey?: string;
  refreshIntervalMs?: number;
  options?: Record<string, unknown>;
}

export interface DashboardLayout {
  id: string;
  name: string;
  userId?: string;
  widgets: DashboardWidgetConfig[];
  columns?: number;
}

export interface DashboardDataResponse {
  widgetId: string;
  timestamp: Date | string;
  data: unknown;
  meta?: Record<string, unknown>;
}

// ==========================================
// Pagination, Filtering & Sorting Types
// ==========================================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  skip: number;
  take: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export type FilterOperator =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'nin'
  | 'contains'
  | 'between'
  | 'regex';

export interface FilterRule {
  field: string;
  operator: FilterOperator;
  value: unknown;
}

export interface FilterGroup {
  logic: 'AND' | 'OR';
  rules: (FilterRule | FilterGroup)[];
}

export type FilterCondition = FilterRule | FilterGroup;

export type SortOrder = 'asc' | 'desc';

export interface SortRule {
  field: string;
  order: SortOrder;
}

export interface SortOptions {
  rules: SortRule[];
}

// ==========================================
// Export Support Types
// ==========================================

export type ExportFormat = 'csv' | 'excel' | 'pdf' | 'json';

export interface ExportColumn {
  key: string;
  header: string;
  width?: number;
  formatter?: (value: unknown, row: Record<string, unknown>) => string;
}

export interface ExportOptions {
  title?: string;
  subtitle?: string;
  dateFormat?: string;
  includeTimestamp?: boolean;
  maxRows?: number;
  customHeader?: string;
}

export interface ExportResult {
  format: ExportFormat;
  fileName: string;
  mimeType: string;
  buffer: Buffer | string;
  rowCount: number;
  generatedAt: Date | string;
}
