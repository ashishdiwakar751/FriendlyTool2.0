/**
 * Admin User Management - Controller
 * Express controller handling Admin User endpoints:
 * - GET /api/v1/admin/users
 * - GET /api/v1/admin/users/export
 * - GET /api/v1/admin/users/:id
 * - PATCH /api/v1/admin/users/:id
 * - PATCH /api/v1/admin/users/:id/status
 * - PATCH /api/v1/admin/users/:id/role
 * - POST /api/v1/admin/users/:id/reset-password
 * - POST /api/v1/admin/users/:id/logout
 * - DELETE /api/v1/admin/users/:id
 * - POST /api/v1/admin/users/:id/restore
 * - POST /api/v1/admin/users/bulk
 * Phase 9.3 — User Management
 */

import type { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import type { AdminPermission, AdminRole } from '../admin.types.js';
import type { UserRole, UserStatus } from '../../../interfaces/user.interface.js';
import { UsersService, defaultUsersService } from './users.service.js';
import type { IUsersController } from './users.interface.js';
import type { UserExportOptions, UserQueryFilter } from './users.types.js';

export class UsersController implements IUsersController {
  private readonly service: UsersService;

  constructor(service: UsersService = defaultUsersService) {
    this.service = service;
  }

  /**
   * Helper: Extract current authenticated admin's roles and permissions
   */
  private getAuthContext(req: Request): { roles: AdminRole[]; permissions: AdminPermission[] } {
    const user = (req as unknown as { user?: { roles?: AdminRole[]; role?: AdminRole; permissions?: AdminPermission[] } }).user;
    const roles: AdminRole[] = user?.roles || (user?.role ? [user.role] : ['admin']);
    const permissions: AdminPermission[] = user?.permissions || [];
    return { roles, permissions };
  }

  /**
   * GET /api/v1/admin/users
   * User Listing with Search, Filter, Sort, Pagination, and User Statistics
   */
  public listUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);

      const filter: UserQueryFilter = {
        search: req.query.search as string | undefined,
        role: req.query.role ? (String(req.query.role).split(',') as UserRole[]) : undefined,
        status: req.query.status ? (String(req.query.status).split(',') as UserStatus[]) : undefined,
        isVerified: req.query.isVerified !== undefined ? req.query.isVerified === 'true' : undefined,
        isPremium: req.query.isPremium !== undefined ? req.query.isPremium === 'true' : undefined,
        isDeleted: req.query.isDeleted !== undefined ? req.query.isDeleted === 'true' : undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 10,
        sortBy: (req.query.sortBy as string) || 'createdAt',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc',
      };

      const data = await this.service.listUsers(filter, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Users retrieved successfully', data)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/users/export
   * Export users dataset to CSV, Excel, or PDF
   */
  public exportUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);

      const format = (req.query.format as 'csv' | 'excel' | 'pdf') || 'csv';

      const filter: UserQueryFilter = {
        search: req.query.search as string | undefined,
        role: req.query.role ? (String(req.query.role).split(',') as UserRole[]) : undefined,
        status: req.query.status ? (String(req.query.status).split(',') as UserStatus[]) : undefined,
        isVerified: req.query.isVerified !== undefined ? req.query.isVerified === 'true' : undefined,
        isPremium: req.query.isPremium !== undefined ? req.query.isPremium === 'true' : undefined,
        isDeleted: req.query.isDeleted !== undefined ? req.query.isDeleted === 'true' : undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };

      const options: UserExportOptions = { format, filter };

      const exportResult = await this.service.exportUsers(options, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User export generated successfully', exportResult)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/users/:id
   * Get User Details, Activity Summary, Statistics & Permissions
   */
  public getUserById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const userDetails = await this.service.getUserDetails(id, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User details retrieved successfully', userDetails)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/users/:id
   * Update User Profile Details
   */
  public updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const updatedUser = await this.service.updateUser(id, req.body, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User profile updated successfully', updatedUser)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/users/:id/status
   * Update User Account Status (Activate, Deactivate, Suspend, Pending)
   */
  public updateUserStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const updatedUser = await this.service.updateUserStatus(id, req.body, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User status updated successfully', updatedUser)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/users/:id/role
   * Update User Role
   */
  public updateUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const updatedUser = await this.service.updateUserRole(id, req.body, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User role updated successfully', updatedUser)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/users/:id/reset-password
   * Reset User Password by Admin
   */
  public resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const result = await this.service.resetUserPassword(id, req.body, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Password reset executed successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/users/:id/logout
   * Force Logout User (Invalidate Session Tokens)
   */
  public forceLogout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const result = await this.service.forceLogoutUser(id, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User forced logout executed successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/v1/admin/users/:id
   * Soft Delete User Account
   */
  public deleteUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const result = await this.service.deleteUser(id, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User soft-deleted successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/users/:id/restore
   * Restore Soft-Deleted User Account
   */
  public restoreUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);
      const { id } = req.params;

      const restoredUser = await this.service.restoreUser(id, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'User restored successfully', restoredUser)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/users/bulk
   * Execute Bulk Actions on Multiple Users
   */
  public bulkAction = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roles, permissions } = this.getAuthContext(req);

      const bulkResult = await this.service.processBulkAction(req.body, roles, permissions);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Bulk action processed successfully', bulkResult)
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultUsersController = new UsersController();
