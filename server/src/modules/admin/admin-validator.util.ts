/**
 * Admin Foundation - Validator Utilities
 * Reusable validation functions and class for enforcing strict validation & rejection rules:
 * - Validate Admin role
 * - Validate Permissions (reject invalid permissions)
 * - Validate Filters (reject restricted fields, invalid operators, disallowed fields)
 * - Validate Pagination (reject negative page numbers, zero limit, excess limit)
 * - Validate Sorting (reject invalid orders, disallowed fields)
 * Phase 9.1 — Admin Foundation
 */

import {
  ADMIN_ROLES,
  PAGINATION_DEFAULTS,
  PERMISSION_ACTIONS,
  RESOURCE_NAMES,
  RESTRICTED_FILTER_FIELDS,
  SORT_DEFAULTS,
  SUPER_ADMIN_WILDCARD,
  SUPPORTED_FILTER_OPERATORS,
} from './admin.constants.js';
import type { IAdminValidator, ValidationResult } from './admin.interface.js';
import type { FilterRule, PaginationParams, SortOptions, SortRule } from './admin.types.js';

export class AdminValidationError extends Error {
  public readonly errors: string[];

  constructor(message: string, errors: string[] = []) {
    super(message);
    this.name = 'AdminValidationError';
    this.errors = errors;
    Object.setPrototypeOf(this, AdminValidationError.prototype);
  }
}

export class AdminValidator implements IAdminValidator {
  /**
   * Validate Admin Role
   * Rejects empty, non-string, or unknown role strings.
   */
  public validateRole(role: unknown): ValidationResult {
    const errors: string[] = [];

    if (!role || typeof role !== 'string') {
      errors.push('Admin role must be a non-empty string.');
      return { valid: false, errors };
    }

    const trimmed = role.trim();
    if (!ADMIN_ROLES.includes(trimmed as any)) {
      errors.push(`Invalid admin role: "${trimmed}". Allowed roles: ${ADMIN_ROLES.join(', ')}.`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate Permissions
   * Rejects malformed permission strings, invalid structures, or unrecognized permissions.
   */
  public validatePermissions(permissions: unknown): ValidationResult {
    const errors: string[] = [];

    if (!permissions) {
      errors.push('Permissions input cannot be null or undefined.');
      return { valid: false, errors };
    }

    const permArray = Array.isArray(permissions) ? permissions : [permissions];

    if (permArray.length === 0) {
      errors.push('Permissions array cannot be empty.');
      return { valid: false, errors };
    }

    for (let i = 0; i < permArray.length; i++) {
      const p = permArray[i];

      if (typeof p !== 'string' || !p.trim()) {
        errors.push(`Permission at index ${i} must be a non-empty string.`);
        continue;
      }

      const trimmed = p.trim();
      if (trimmed === SUPER_ADMIN_WILDCARD) {
        continue;
      }

      const parts = trimmed.split(':');
      if (parts.length !== 2) {
        errors.push(
          `Permission "${trimmed}" at index ${i} is invalid. Format must be "resource:action" (e.g., "users:read").`
        );
        continue;
      }

      const [resource, action] = parts;

      if (!RESOURCE_NAMES.includes(resource as any)) {
        errors.push(
          `Permission "${trimmed}" at index ${i} has invalid resource "${resource}". Allowed resources: ${RESOURCE_NAMES.join(
            ', '
          )}.`
        );
      }

      if (!PERMISSION_ACTIONS.includes(action as any)) {
        errors.push(
          `Permission "${trimmed}" at index ${i} has invalid action "${action}". Allowed actions: ${PERMISSION_ACTIONS.join(
            ', '
          )}.`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate Filters
   * Rejects restricted/sensitive fields, unsupported operators, and fields not in allowedFields.
   */
  public validateFilters(filters: unknown, allowedFields?: string[]): ValidationResult {
    const errors: string[] = [];

    if (!filters) {
      return { valid: true, errors: [] }; // Empty filter is allowed
    }

    let rules: FilterRule[] = [];

    if (Array.isArray(filters)) {
      rules = filters;
    } else if (typeof filters === 'object' && filters !== null) {
      if ('rules' in (filters as any) && Array.isArray((filters as any).rules)) {
        rules = (filters as any).rules;
      } else {
        // Simple key-value object filter map
        rules = Object.entries(filters).map(([field, value]) => ({
          field,
          operator: 'eq',
          value,
        }));
      }
    } else {
      errors.push('Filters must be an array of FilterRule or a valid filter object.');
      return { valid: false, errors };
    }

    const allowedSet = allowedFields && allowedFields.length > 0 ? new Set(allowedFields.map((f) => f.toLowerCase())) : null;
    const restrictedSet = new Set(RESTRICTED_FILTER_FIELDS.map((f) => f.toLowerCase()));

    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];

      if (!rule || typeof rule !== 'object') {
        errors.push(`Filter rule at index ${i} must be an object.`);
        continue;
      }

      if (!rule.field || typeof rule.field !== 'string') {
        errors.push(`Filter rule at index ${i} is missing a valid string "field".`);
        continue;
      }

      const fieldLower = rule.field.trim().toLowerCase();

      // Check restricted security fields
      if (restrictedSet.has(fieldLower)) {
        errors.push(`Filter rule at index ${i} uses restricted field "${rule.field}". Access denied.`);
      }

      // Check allowed fields whitelist if provided
      if (allowedSet && !allowedSet.has(fieldLower)) {
        errors.push(
          `Filter rule at index ${i} uses field "${rule.field}" which is not in the allowed fields list.`
        );
      }

      // Check operator
      if (!rule.operator || !SUPPORTED_FILTER_OPERATORS.includes(rule.operator as any)) {
        errors.push(
          `Filter rule at index ${i} has unsupported operator "${rule.operator}". Allowed operators: ${SUPPORTED_FILTER_OPERATORS.join(
            ', '
          )}.`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate Pagination
   * Rejects non-numeric, negative page numbers (< 1), zero limit, or limit exceeding max (500).
   */
  public validatePagination(params: unknown): ValidationResult {
    const errors: string[] = [];

    if (!params || typeof params !== 'object') {
      errors.push('Pagination parameters must be an object containing page and/or limit.');
      return { valid: false, errors };
    }

    const p = params as PaginationParams;

    if (p.page !== undefined) {
      const pageNum = Number(p.page);
      if (isNaN(pageNum) || !Number.isInteger(pageNum)) {
        errors.push(`Pagination "page" must be an integer. Received: ${p.page}.`);
      } else if (pageNum < PAGINATION_DEFAULTS.MIN_PAGE) {
        errors.push(`Pagination "page" must be greater than or equal to ${PAGINATION_DEFAULTS.MIN_PAGE}. Received: ${pageNum}.`);
      }
    }

    if (p.limit !== undefined) {
      const limitNum = Number(p.limit);
      if (isNaN(limitNum) || !Number.isInteger(limitNum)) {
        errors.push(`Pagination "limit" must be an integer. Received: ${p.limit}.`);
      } else if (limitNum < PAGINATION_DEFAULTS.MIN_LIMIT) {
        errors.push(`Pagination "limit" must be greater than or equal to ${PAGINATION_DEFAULTS.MIN_LIMIT}. Received: ${limitNum}.`);
      } else if (limitNum > PAGINATION_DEFAULTS.MAX_LIMIT) {
        errors.push(
          `Pagination "limit" cannot exceed ${PAGINATION_DEFAULTS.MAX_LIMIT}. Received: ${limitNum}.`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate Sorting
   * Rejects invalid sort directions, restricted fields, or fields not in allowedFields whitelist.
   */
  public validateSorting(sort: unknown, allowedFields?: string[]): ValidationResult {
    const errors: string[] = [];

    if (!sort) {
      return { valid: true, errors: [] }; // Empty sort is allowed
    }

    let rules: SortRule[] = [];

    if (typeof sort === 'string') {
      const parts = sort.split(',').map((s) => s.trim()).filter(Boolean);
      for (const part of parts) {
        if (part.startsWith('-')) {
          rules.push({ field: part.slice(1).trim(), order: 'desc' });
        } else if (part.includes(':')) {
          const [f, o] = part.split(':').map((s) => s.trim());
          rules.push({ field: f, order: o as any });
        } else {
          rules.push({ field: part, order: 'asc' });
        }
      }
    } else if (typeof sort === 'object' && sort !== null && 'rules' in (sort as any) && Array.isArray((sort as any).rules)) {
      rules = (sort as SortOptions).rules;
    } else {
      errors.push('Sort must be a comma-separated string or a SortOptions object with a "rules" array.');
      return { valid: false, errors };
    }

    const allowedSet = allowedFields && allowedFields.length > 0 ? new Set(allowedFields.map((f) => f.toLowerCase())) : null;
    const restrictedSet = new Set(RESTRICTED_FILTER_FIELDS.map((f) => f.toLowerCase()));

    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];

      if (!rule || typeof rule !== 'object') {
        errors.push(`Sort rule at index ${i} must be an object.`);
        continue;
      }

      if (!rule.field || typeof rule.field !== 'string') {
        errors.push(`Sort rule at index ${i} is missing a valid string "field".`);
        continue;
      }

      const fieldLower = rule.field.trim().toLowerCase();

      if (restrictedSet.has(fieldLower)) {
        errors.push(`Sort rule at index ${i} uses restricted field "${rule.field}". Access denied.`);
      }

      if (allowedSet && !allowedSet.has(fieldLower)) {
        errors.push(`Sort rule at index ${i} uses field "${rule.field}" which is not in the allowed sort fields.`);
      }

      if (!rule.order || !SORT_DEFAULTS.ALLOWED_ORDERS.includes(rule.order as any)) {
        errors.push(
          `Sort rule at index ${i} has invalid order "${rule.order}". Allowed orders: ${SORT_DEFAULTS.ALLOWED_ORDERS.join(', ')}.`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export const defaultAdminValidator = new AdminValidator();
