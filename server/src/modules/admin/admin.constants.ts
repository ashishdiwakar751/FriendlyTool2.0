/**
 * Admin Foundation - Constants
 * Centralized constant definitions for roles, permissions, RBAC maps,
 * pagination defaults, filter operators, sorting rules, and export settings.
 * Phase 9.1 — Admin Foundation
 */

import type { AdminPermission, AdminRole, ExportFormat, PermissionAction, ResourceName, RolePermissionMap } from './admin.types.js';

// ==========================================
// Roles & RBAC Constants
// ==========================================

export const ADMIN_ROLES: readonly AdminRole[] = [
  'super_admin',
  'admin',
  'moderator',
  'analyst',
  'support',
  'auditor',
] as const;

export const RESOURCE_NAMES: readonly ResourceName[] = [
  'dashboard',
  'users',
  'tools',
  'files',
  'logs',
  'feedback',
  'settings',
  'monitoring',
  'audit',
  'analytics',
] as const;

export const PERMISSION_ACTIONS: readonly PermissionAction[] = [
  'create',
  'read',
  'update',
  'delete',
  'manage',
  'export',
  'execute',
] as const;

export const SUPER_ADMIN_WILDCARD: AdminPermission = 'admin:all';

export const ROLE_PERMISSIONS_MAP: Record<AdminRole, RolePermissionMap> = {
  super_admin: {
    role: 'super_admin',
    description: 'Full system control with all permissions across all resources.',
    permissions: [SUPER_ADMIN_WILDCARD],
  },
  admin: {
    role: 'admin',
    description: 'Administrative access for management, users, analytics, settings, logs, and exports.',
    permissions: [
      'dashboard:read',
      'users:create',
      'users:read',
      'users:update',
      'users:delete',
      'users:export',
      'tools:read',
      'tools:manage',
      'files:read',
      'files:delete',
      'files:export',
      'logs:read',
      'feedback:read',
      'feedback:update',
      'settings:read',
      'settings:update',
      'analytics:read',
      'audit:read',
      'monitoring:read',
    ],
  },
  moderator: {
    role: 'moderator',
    description: 'Content and community moderation access.',
    permissions: [
      'dashboard:read',
      'users:read',
      'files:read',
      'feedback:read',
      'feedback:update',
      'logs:read',
    ],
  },
  analyst: {
    role: 'analyst',
    description: 'Read and export access for data analytics and reporting.',
    permissions: [
      'dashboard:read',
      'tools:read',
      'files:read',
      'analytics:read',
      'analytics:export',
      'feedback:read',
      'logs:read',
    ],
  },
  support: {
    role: 'support',
    description: 'Customer support access for user inspection and troubleshooting.',
    permissions: [
      'dashboard:read',
      'users:read',
      'files:read',
      'feedback:read',
      'feedback:update',
      'logs:read',
    ],
  },
  auditor: {
    role: 'auditor',
    description: 'Security and compliance auditor with read and export access to audit logs.',
    permissions: [
      'dashboard:read',
      'logs:read',
      'logs:export',
      'audit:read',
      'audit:export',
      'monitoring:read',
    ],
  },
};

// ==========================================
// Pagination Constants
// ==========================================

export const PAGINATION_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MIN_PAGE: 1,
  MIN_LIMIT: 1,
  MAX_LIMIT: 500,
} as const;

// ==========================================
// Filter Constants
// ==========================================

export const SUPPORTED_FILTER_OPERATORS = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'nin',
  'contains',
  'between',
  'regex',
] as const;

export const RESTRICTED_FILTER_FIELDS = [
  '__proto__',
  'constructor',
  'prototype',
  'password',
  'passwordHash',
  'token',
  'secret',
  'apiKey',
  'privateKey',
] as const;

// ==========================================
// Sort Constants
// ==========================================

export const SORT_DEFAULTS = {
  DEFAULT_ORDER: 'asc' as const,
  ALLOWED_ORDERS: ['asc', 'desc'] as const,
};

// ==========================================
// Export Constants
// ==========================================

export const SUPPORTED_EXPORT_FORMATS: readonly ExportFormat[] = [
  'csv',
  'excel',
  'pdf',
  'json',
] as const;

export const EXPORT_MIME_TYPES: Record<ExportFormat, string> = {
  csv: 'text/csv',
  excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
  json: 'application/json',
};

export const EXPORT_DEFAULTS = {
  DEFAULT_LIMIT: 10000,
  MAX_LIMIT: 50000,
  DEFAULT_DATE_FORMAT: 'YYYY-MM-DD HH:mm:ss',
} as const;

// ==========================================
// Audit & Monitoring Constants
// ==========================================

export const AUDIT_DEFAULTS = {
  RETENTION_DAYS: 90,
  DEFAULT_LEVEL: 'info' as const,
} as const;
