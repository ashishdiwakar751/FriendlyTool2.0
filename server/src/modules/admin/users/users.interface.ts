/**
 * Admin User Management - Interfaces
 * Phase 9.3 — User Management
 */

import type { Request, Response, NextFunction } from 'express';
import type { IUser, UserRole, UserStatus } from '../../../interfaces/user.interface.js';
import type { AdminPermission, AdminRole, ExportResult, PaginationMeta } from '../admin.types.js';
import type {
  BulkActionDto,
  BulkActionResult,
  ResetPasswordDto,
  SafeUser,
  UpdateUserProfileDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
  UserActivitySummary,
  UserDetailResponse,
  UserExportOptions,
  UserQueryFilter,
  UserStats,
} from './users.types.js';

export interface IUsersRepository {
  findUsers(filter: UserQueryFilter): Promise<{
    users: IUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  findUserById(id: string, includeDeleted?: boolean): Promise<IUser | null>;
  findUserByEmail(email: string): Promise<IUser | null>;
  updateUser(id: string, updateData: Partial<IUser>): Promise<IUser | null>;
  softDeleteUser(id: string): Promise<boolean>;
  restoreUser(id: string): Promise<IUser | null>;
  getUserStatistics(): Promise<UserStats>;
  getUserActivitySummary(userId: string): Promise<UserActivitySummary>;
  bulkUpdateStatus(userIds: string[], status: UserStatus): Promise<number>;
  bulkSoftDelete(userIds: string[]): Promise<number>;
  bulkRestore(userIds: string[]): Promise<number>;
  bulkUpdateRole(userIds: string[], role: UserRole): Promise<number>;
  getAllUsersForExport(filter?: UserQueryFilter): Promise<IUser[]>;
}

export interface IUsersService {
  listUsers(
    filter: UserQueryFilter,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{
    users: SafeUser[];
    pagination: PaginationMeta;
    stats: UserStats;
  }>;
  getUserDetails(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<UserDetailResponse>;
  updateUser(
    userId: string,
    updateData: UpdateUserProfileDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser>;
  updateUserStatus(
    userId: string,
    statusData: UpdateUserStatusDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser>;
  updateUserRole(
    userId: string,
    roleData: UpdateUserRoleDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser>;
  resetUserPassword(
    userId: string,
    resetData: ResetPasswordDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{ message: string; temporaryPassword?: string }>;
  forceLogoutUser(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{ success: boolean; message: string }>;
  deleteUser(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<{ success: boolean; message: string }>;
  restoreUser(
    userId: string,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<SafeUser>;
  exportUsers(
    options: UserExportOptions,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<ExportResult>;
  processBulkAction(
    bulkDto: BulkActionDto,
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<BulkActionResult>;
  getUserStats(
    currentAdminRoles: AdminRole[],
    currentAdminPermissions: AdminPermission[]
  ): Promise<UserStats>;
}

export interface IUsersController {
  listUsers(req: Request, res: Response, next: NextFunction): Promise<void>;
  getUserById(req: Request, res: Response, next: NextFunction): Promise<void>;
  updateUser(req: Request, res: Response, next: NextFunction): Promise<void>;
  updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
  updateUserRole(req: Request, res: Response, next: NextFunction): Promise<void>;
  resetPassword(req: Request, res: Response, next: NextFunction): Promise<void>;
  forceLogout(req: Request, res: Response, next: NextFunction): Promise<void>;
  deleteUser(req: Request, res: Response, next: NextFunction): Promise<void>;
  restoreUser(req: Request, res: Response, next: NextFunction): Promise<void>;
  exportUsers(req: Request, res: Response, next: NextFunction): Promise<void>;
  bulkAction(req: Request, res: Response, next: NextFunction): Promise<void>;
}
