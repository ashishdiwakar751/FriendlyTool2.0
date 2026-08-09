/**
 * Admin Foundation - Service
 * Pure foundation service providing reusable administrative utilities:
 * - validate()
 * - checkPermission()
 * - buildFilter()
 * - buildPagination()
 * - buildSort()
 * - export()
 * - cleanup()
 * NO dashboard/business logic. Foundation ONLY.
 * Phase 9.1 — Admin Foundation
 */

import { ROLE_PERMISSIONS_MAP, SUPER_ADMIN_WILDCARD } from './admin.constants.js';
import { adminFactory } from './admin.factory.js';
import type { IAdminService, ValidationResult } from './admin.interface.js';
import type {
  AdminPermission,
  AdminRole,
  ExportColumn,
  ExportFormat,
  ExportOptions,
  ExportResult,
  FilterCondition,
  FilterRule,
  PaginationMeta,
  PaginationParams,
  PermissionCheckOptions,
  SortOptions,
} from './admin.types.js';
import {
  buildExportResult,
  buildFilterPredicate,
  calculatePaginationMeta,
  normalizeSortOptions,
} from './admin.util.js';
import { AdminValidationError, defaultAdminValidator } from './admin-validator.util.js';

export class AdminService implements IAdminService {
  private readonly validator = defaultAdminValidator;

  constructor() {
    // Automatically register self in factory if not registered
    try {
      if (!adminFactory.getAdminService()) {
        adminFactory.registerAdminService(this);
      }
    } catch {
      adminFactory.registerAdminService(this);
    }
  }

  /**
   * Universal Validation Entry Point
   * Validates Admin roles, permissions, filters, pagination, or sorting.
   */
  public validate(
    target: 'role' | 'permission' | 'filter' | 'pagination' | 'sort',
    data: unknown,
    allowedFields?: string[]
  ): ValidationResult {
    switch (target) {
      case 'role':
        return this.validator.validateRole(data);
      case 'permission':
        return this.validator.validatePermissions(data);
      case 'filter':
        return this.validator.validateFilters(data, allowedFields);
      case 'pagination':
        return this.validator.validatePagination(data);
      case 'sort':
        return this.validator.validateSorting(data, allowedFields);
      default:
        return {
          valid: false,
          errors: [`Unknown validation target "${String(target)}".`],
        };
    }
  }

  /**
   * RBAC Permission Checker
   * Evaluates user roles, wildcard permissions, inheritance, and direct permissions.
   */
  public checkPermission(
    userRoles: AdminRole[],
    userPermissions: AdminPermission[] = [],
    requiredPermission: AdminPermission,
    _options?: PermissionCheckOptions
  ): boolean {
    if (!requiredPermission) return false;

    // 1. Super Admin or Direct Wildcard Check
    if (userPermissions.includes(SUPER_ADMIN_WILDCARD) || userPermissions.includes(requiredPermission)) {
      return true;
    }

    if (!userRoles || userRoles.length === 0) {
      return false;
    }

    // 2. Role-based Permission Mapping Check with Inheritance support
    const visitedRoles = new Set<AdminRole>();

    const checkRoleRecursively = (role: AdminRole): boolean => {
      if (visitedRoles.has(role)) return false;
      visitedRoles.add(role);

      const roleMap = ROLE_PERMISSIONS_MAP[role];
      if (!roleMap) return false;

      // Check if role has super_admin wildcard or exact required permission
      if (roleMap.permissions.includes(SUPER_ADMIN_WILDCARD) || roleMap.permissions.includes(requiredPermission)) {
        return true;
      }

      // Check resource level wildcard (e.g. "users:*" if requested "users:read")
      const [resource] = requiredPermission.split(':');
      if (resource && roleMap.permissions.includes(`${resource}:manage` as AdminPermission)) {
        return true;
      }

      // Check inherited roles
      if (roleMap.inherits && roleMap.inherits.length > 0) {
        for (const inheritedRole of roleMap.inherits) {
          if (checkRoleRecursively(inheritedRole)) {
            return true;
          }
        }
      }

      return false;
    };

    for (const role of userRoles) {
      if (checkRoleRecursively(role)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Build Filter Condition
   * Validates filter rules and returns sanitized filter predicate. Rejects invalid filters.
   */
  public buildFilter(rules: FilterRule[], allowedFields?: string[]): FilterCondition {
    const validation = this.validate('filter', rules, allowedFields);
    if (!validation.valid) {
      throw new AdminValidationError('Filter validation failed. Rejected invalid filter.', validation.errors);
    }
    return buildFilterPredicate(rules || []);
  }

  /**
   * Build Pagination Metadata
   * Validates pagination parameters and calculates skip/take/meta. Rejects invalid pagination.
   */
  public buildPagination(params: PaginationParams): PaginationMeta {
    const validation = this.validate('pagination', params);
    if (!validation.valid) {
      throw new AdminValidationError('Pagination validation failed. Rejected invalid pagination.', validation.errors);
    }
    return calculatePaginationMeta(0, params?.page, params?.limit);
  }

  /**
   * Build Sort Options
   * Validates sorting input and normalizes sort rules. Rejects invalid sorting.
   */
  public buildSort(sortInput: SortOptions | string, allowedFields?: string[]): SortOptions {
    const validation = this.validate('sort', sortInput, allowedFields);
    if (!validation.valid) {
      throw new AdminValidationError('Sorting validation failed. Rejected invalid sort rules.', validation.errors);
    }
    return normalizeSortOptions(sortInput);
  }

  /**
   * Export Engine Foundation
   * Formats data into CSV, Excel, PDF, or JSON exports via providers or internal utils.
   */
  public async export<T extends Record<string, unknown>>(
    format: ExportFormat,
    data: T[],
    columns: ExportColumn[],
    options?: ExportOptions
  ): Promise<ExportResult> {
    const registeredProvider = adminFactory.getExportProvider(format);
    if (registeredProvider) {
      return registeredProvider.generate(data, columns, options);
    }
    return buildExportResult(format, data, columns, options);
  }

  /**
   * Cleanup Foundation Resources
   */
  public cleanup(): void {
    // Foundation cleanup hook for temporary cache/providers
  }
}

export const defaultAdminService = new AdminService();
