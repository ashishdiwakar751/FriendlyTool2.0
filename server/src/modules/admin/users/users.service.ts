/**
 * Admin User Management - Service
 * Business logic ONLY.
 * Reuses Admin Foundation, Auth PasswordUtil, and Repository.
 * Phase 9.3 — User Management
 */

import { defaultAdminService, AdminService } from '../admin.service.js';
import type { AdminPermission, AdminRole, ExportColumn, ExportResult, PaginationMeta } from '../admin.types.js';
import { PasswordUtil } from '../../auth/utils/password.util.js';
import type { IUser, UserRole } from '../../../interfaces/user.interface.js';
import { UsersRepository, defaultUsersRepository } from './users.repository.js';
import type { IUsersService } from './users.interface.js';
import type {
  BulkActionDto,
  BulkActionResult,
  ResetPasswordDto,
  SafeUser,
  UpdateUserProfileDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
  UserDetailResponse,
  UserExportOptions,
  UserQueryFilter,
  UserSessionSummary,
  UserStats,
} from './users.types.js';

export class UsersService implements IUsersService {
  private readonly repository: UsersRepository;
  private readonly adminFoundationService: AdminService;

  constructor(
    repository: UsersRepository = defaultUsersRepository,
    adminFoundationService: AdminService = defaultAdminService
  ) {
    this.repository = repository;
    this.adminFoundationService = adminFoundationService;
  }

  /**
   * Helper: Sanitize user object to never expose password, secrets, or internal fields
   */
  private sanitizeUser(user: IUser | Record<string, unknown>): SafeUser {
    const raw = typeof (user as { toObject?: () => Record<string, unknown> }).toObject === 'function'
      ? (user as { toObject: () => Record<string, unknown> }).toObject()
      : (user as Record<string, unknown>);

    const {
      password,
      emailVerificationToken,
      passwordResetToken,
      passwordResetExpires,
      emailVerificationExpires,
      ...safeFields
    } = raw;

    return {
      ...safeFields,
      _id: String(raw._id || raw.id || ''),
    } as SafeUser;
  }

  /**
   * Helper: Check RBAC permission using Admin Foundation
   */
  private enforcePermission(
    roles: AdminRole[],
    permissions: AdminPermission[],
    required: AdminPermission,
    actionName: string
  ): void {
    const allowed = this.adminFoundationService.checkPermission(roles, permissions, required);
    if (!allowed) {
      throw new Error(`Forbidden: You lack permission "${required}" to perform ${actionName}.`);
    }
  }

  /**
   * Helper: Enforce superadmin modification safety
   */
  private checkRoleHierarchy(targetUserRole: string, currentAdminRoles: AdminRole[]): void {
    const isCurrentSuperAdmin =
      currentAdminRoles.includes('super_admin') || currentAdminRoles.includes('superadmin' as AdminRole);
    if (targetUserRole === 'superadmin' || targetUserRole === 'super_admin') {
      if (!isCurrentSuperAdmin) {
        throw new Error('Forbidden: Only Super Administrators can modify Super Admin accounts.');
      }
    }
  }

  /**
   * User Listing with Search, Filters, Sorting & Pagination
   */
  public async listUsers(
    filter: UserQueryFilter,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{
    users: SafeUser[];
    pagination: PaginationMeta;
    stats: UserStats;
  }> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:read', 'list users');

    const result = await this.repository.findUsers(filter);
    const sanitizedUsers = result.users.map((u) => this.sanitizeUser(u));

    const pagination: PaginationMeta = {
      totalItems: result.total,
      itemCount: sanitizedUsers.length,
      itemsPerPage: result.limit,
      totalPages: result.totalPages,
      currentPage: result.page,
      hasNextPage: result.page < result.totalPages,
      hasPreviousPage: result.page > 1,
    };

    const stats = await this.repository.getUserStatistics();

    return {
      users: sanitizedUsers,
      pagination,
      stats,
    };
  }

  /**
   * Get User Details including stats, activity summary, permissions, and sessions
   */
  public async getUserDetails(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<UserDetailResponse> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:read', 'view user details');

    const user = await this.repository.findUserById(userId, true);
    if (!user) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    const activitySummary = await this.repository.getUserActivitySummary(userId);

    const assessedPermissions =
      user.role === 'superadmin'
        ? ['admin:all']
        : user.role === 'admin'
        ? ['users:read', 'users:update', 'tools:read', 'files:read', 'dashboard:read']
        : ['profile:read', 'files:own', 'history:own'];

    const sessions: UserSessionSummary[] = [
      {
        id: `sess_${user._id}`,
        lastLogin: user.lastLogin || null,
        loginProvider: user.loginProvider || 'local',
        status: user.status === 'active' ? 'active' : 'inactive',
        isCurrentSession: false,
      },
    ];

    return {
      user: this.sanitizeUser(user),
      stats: activitySummary,
      permissions: assessedPermissions,
      sessions,
    };
  }

  /**
   * Update User Profile Details
   */
  public async updateUser(
    userId: string,
    updateData: UpdateUserProfileDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:update', 'update user profile');

    const targetUser = await this.repository.findUserById(userId);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    this.checkRoleHierarchy(targetUser.role, currentAdminRoles);

    if (updateData.email && updateData.email.toLowerCase() !== targetUser.email.toLowerCase()) {
      const existingEmail = await this.repository.findUserByEmail(updateData.email);
      if (existingEmail && String(existingEmail._id) !== userId) {
        throw new Error(`Email address "${updateData.email}" is already taken by another user.`);
      }
    }

    const updated = await this.repository.updateUser(userId, updateData as Partial<IUser>);
    if (!updated) {
      throw new Error('Failed to update user profile.');
    }

    return this.sanitizeUser(updated);
  }

  /**
   * Update User Status (active, inactive, suspended, pending)
   */
  public async updateUserStatus(
    userId: string,
    statusData: UpdateUserStatusDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:update', 'update user status');

    const targetUser = await this.repository.findUserById(userId);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    this.checkRoleHierarchy(targetUser.role, currentAdminRoles);

    const updated = await this.repository.updateUser(userId, { status: statusData.status });
    if (!updated) {
      throw new Error('Failed to update user status.');
    }

    return this.sanitizeUser(updated);
  }

  /**
   * Update User Role
   */
  public async updateUserRole(
    userId: string,
    roleData: UpdateUserRoleDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:update', 'update user role');

    const targetUser = await this.repository.findUserById(userId);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    this.checkRoleHierarchy(targetUser.role, currentAdminRoles);

    // Only Super Admin can assign superadmin role
    if (roleData.role === 'superadmin' || roleData.role === ('super_admin' as UserRole)) {
      const isCurrentSuperAdmin =
        currentAdminRoles.includes('super_admin') || currentAdminRoles.includes('superadmin' as AdminRole);
      if (!isCurrentSuperAdmin) {
        throw new Error('Forbidden: Only Super Administrators can grant the Super Admin role.');
      }
    }

    const updated = await this.repository.updateUser(userId, { role: roleData.role });
    if (!updated) {
      throw new Error('Failed to update user role.');
    }

    return this.sanitizeUser(updated);
  }

  /**
   * Reset User Password by Admin
   */
  public async resetUserPassword(
    userId: string,
    resetData: ResetPasswordDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{ message: string; temporaryPassword?: string }> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:update', 'reset user password');

    const targetUser = await this.repository.findUserById(userId);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    this.checkRoleHierarchy(targetUser.role, currentAdminRoles);

    const plainPassword = resetData.newPassword || `Reset#${Math.random().toString(36).substring(2, 10)}!`;
    const hashedPassword = await PasswordUtil.hash(plainPassword);

    await this.repository.updateUser(userId, {
      password: hashedPassword,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      accountLockedUntil: null,
    });

    return {
      message: `Password for user "${targetUser.email}" reset successfully.`,
      temporaryPassword: resetData.newPassword ? undefined : plainPassword,
    };
  }

  /**
   * Force Logout User (Invalidates JWT Tokens by updating passwordChangedAt)
   */
  public async forceLogoutUser(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{ success: boolean; message: string }> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:update', 'force logout user');

    const targetUser = await this.repository.findUserById(userId);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    await this.repository.updateUser(userId, { passwordChangedAt: new Date() });

    return {
      success: true,
      message: `User "${targetUser.email}" active sessions invalidated successfully.`,
    };
  }

  /**
   * Soft Delete User
   */
  public async deleteUser(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{ success: boolean; message: string }> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:delete', 'soft delete user');

    const targetUser = await this.repository.findUserById(userId);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    this.checkRoleHierarchy(targetUser.role, currentAdminRoles);

    const success = await this.repository.softDeleteUser(userId);
    if (!success) {
      throw new Error('Failed to soft delete user.');
    }

    return {
      success: true,
      message: `User "${targetUser.email}" soft-deleted successfully.`,
    };
  }

  /**
   * Restore Soft-Deleted User
   */
  public async restoreUser(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:update', 'restore deleted user');

    const targetUser = await this.repository.findUserById(userId, true);
    if (!targetUser) {
      throw new Error(`User not found with ID "${userId}".`);
    }

    const restored = await this.repository.restoreUser(userId);
    if (!restored) {
      throw new Error('Failed to restore user.');
    }

    return this.sanitizeUser(restored);
  }

  /**
   * Export Users dataset (CSV, Excel, PDF)
   */
  public async exportUsers(
    options: UserExportOptions,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<ExportResult> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:export', 'export users');

    const rawUsers = await this.repository.getAllUsersForExport(options.filter);
    const exportData = rawUsers.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      isVerified: u.isVerified ? 'Yes' : 'No',
      isPremium: u.isPremium ? 'Yes' : 'No',
      createdAt: u.createdAt ? u.createdAt.toISOString() : '',
      lastLogin: u.lastLogin ? u.lastLogin.toISOString() : 'Never',
    }));

    const columns: ExportColumn[] = [
      { field: 'id', header: 'User ID' },
      { field: 'name', header: 'Full Name' },
      { field: 'email', header: 'Email Address' },
      { field: 'role', header: 'Role' },
      { field: 'status', header: 'Status' },
      { field: 'isVerified', header: 'Verified' },
      { field: 'isPremium', header: 'Premium' },
      { field: 'createdAt', header: 'Created At' },
      { field: 'lastLogin', header: 'Last Login' },
    ];

    return this.adminFoundationService.export(options.format, exportData, columns, {
      title: 'User Management Export',
      filename: `users_export_${Date.now()}.${options.format}`,
    });
  }

  /**
   * Process Bulk Operations on Users
   */
  public async processBulkAction(
    bulkDto: BulkActionDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<BulkActionResult> {
    const actionPermissionMap: Record<string, AdminPermission> = {
      suspend: 'users:update',
      activate: 'users:update',
      deactivate: 'users:update',
      delete: 'users:delete',
      restore: 'users:update',
      update_role: 'users:update',
    };

    const requiredPermission = actionPermissionMap[bulkDto.action] || 'users:update';
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, requiredPermission, `bulk action "${bulkDto.action}"`);

    const userIds = bulkDto.userIds || [];
    const details: Array<{ userId: string; success: boolean; error?: string }> = [];

    let successful = 0;
    let failed = 0;

    for (const id of userIds) {
      try {
        switch (bulkDto.action) {
          case 'suspend':
            await this.updateUserStatus(id, { status: 'suspended' }, currentAdminRoles, currentAdminPermissions);
            break;
          case 'activate':
            await this.updateUserStatus(id, { status: 'active' }, currentAdminRoles, currentAdminPermissions);
            break;
          case 'deactivate':
            await this.updateUserStatus(id, { status: 'inactive' }, currentAdminRoles, currentAdminPermissions);
            break;
          case 'delete':
            await this.deleteUser(id, currentAdminRoles, currentAdminPermissions);
            break;
          case 'restore':
            await this.restoreUser(id, currentAdminRoles, currentAdminPermissions);
            break;
          case 'update_role':
            if (!bulkDto.targetRole) {
              throw new Error('Target role is required for update_role bulk action.');
            }
            await this.updateUserRole(id, { role: bulkDto.targetRole }, currentAdminRoles, currentAdminPermissions);
            break;
          default:
            throw new Error(`Unsupported bulk action "${bulkDto.action}".`);
        }
        details.push({ userId: id, success: true });
        successful++;
      } catch (err) {
        failed++;
        details.push({
          userId: id,
          success: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return {
      total: userIds.length,
      successful,
      failed,
      details,
    };
  }

  /**
   * Get User Statistics Summary
   */
  public async getUserStats(
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<UserStats> {
    this.enforcePermission(currentAdminRoles, currentAdminPermissions, 'users:read', 'get user statistics');
    return this.repository.getUserStatistics();
  }
}

export const defaultUsersService = new UsersService();
