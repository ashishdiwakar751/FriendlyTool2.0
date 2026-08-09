/**
 * Admin User Management - Repository
 * Database queries ONLY. No business logic.
 * Reads & updates User, History, ActivityLog, ProcessingJob, File models.
 * Phase 9.3 — User Management
 */

import mongoose from 'mongoose';
import { User, History, ActivityLog, ProcessingJob, File } from '../../../models/index.js';
import type { IUser, UserRole, UserStatus } from '../../../interfaces/user.interface.js';
import type { IUsersRepository } from './users.interface.js';
import type {
  UserActivityItemSummary,
  UserActivitySummary,
  UserFileItemSummary,
  UserJobItemSummary,
  UserQueryFilter,
  UserStats,
} from './users.types.js';

export class UsersRepository implements IUsersRepository {
  /**
   * Search, filter, sort, and paginate users
   */
  public async findUsers(filter: UserQueryFilter): Promise<{
    users: IUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, filter.page || 1);
    const limit = Math.max(1, Math.min(100, filter.limit || 10));
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {};

    if (filter.isDeleted !== undefined) {
      query.isDeleted = filter.isDeleted;
    } else {
      query.isDeleted = false;
    }

    if (filter.search && filter.search.trim() !== '') {
      const searchRegex = new RegExp(filter.search.trim(), 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    if (filter.role) {
      query.role = Array.isArray(filter.role) ? { $in: filter.role } : filter.role;
    }

    if (filter.status) {
      query.status = Array.isArray(filter.status) ? { $in: filter.status } : filter.status;
    }

    if (filter.isVerified !== undefined) {
      query.isVerified = filter.isVerified;
    }

    if (filter.isPremium !== undefined) {
      query.isPremium = filter.isPremium;
    }

    if (filter.startDate || filter.endDate) {
      const dateRange: Record<string, Date> = {};
      if (filter.startDate) dateRange.$gte = new Date(filter.startDate);
      if (filter.endDate) dateRange.$lte = new Date(filter.endDate);
      query.createdAt = dateRange;
    }

    const sortField = filter.sortBy || 'createdAt';
    const sortOrder = filter.sortOrder === 'asc' ? 1 : -1;
    const sortOptions: Record<string, 1 | -1> = { [sortField]: sortOrder };

    const [users, total] = await Promise.all([
      User.find(query).sort(sortOptions).skip(skip).limit(limit).exec(),
      User.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      users,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find single user by ID
   */
  public async findUserById(id: string, includeDeleted = false): Promise<IUser | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    const query: Record<string, unknown> = { _id: id };
    if (!includeDeleted) {
      query.isDeleted = false;
    }
    return User.findOne(query).exec();
  }

  /**
   * Find user by email
   */
  public async findUserByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  /**
   * Update user details
   */
  public async updateUser(id: string, updateData: Partial<IUser>): Promise<IUser | null> {
    return User.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true }).exec();
  }

  /**
   * Soft delete user
   */
  public async softDeleteUser(id: string): Promise<boolean> {
    const result = await User.findByIdAndUpdate(
      id,
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
          status: 'inactive',
        },
      },
      { new: true }
    ).exec();

    return !!result;
  }

  /**
   * Restore soft-deleted user
   */
  public async restoreUser(id: string): Promise<IUser | null> {
    return User.findByIdAndUpdate(
      id,
      {
        $set: {
          isDeleted: false,
          deletedAt: null,
          status: 'active',
        },
      },
      { new: true }
    ).exec();
  }

  /**
   * Get overall user statistics
   */
  public async getUserStatistics(): Promise<UserStats> {
    const now = new Date();
    const past24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const past7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const past30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      suspendedUsers,
      pendingUsers,
      verifiedUsers,
      unverifiedUsers,
      premiumUsers,
      freeUsers,
      newUsers24h,
      newUsers7d,
      newUsers30d,
      deletedUsers,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: false }),
      User.countDocuments({ isDeleted: false, status: 'active' }),
      User.countDocuments({ isDeleted: false, status: 'inactive' }),
      User.countDocuments({ isDeleted: false, status: 'suspended' }),
      User.countDocuments({ isDeleted: false, status: 'pending' }),
      User.countDocuments({ isDeleted: false, isVerified: true }),
      User.countDocuments({ isDeleted: false, isVerified: false }),
      User.countDocuments({ isDeleted: false, isPremium: true }),
      User.countDocuments({ isDeleted: false, isPremium: false }),
      User.countDocuments({ isDeleted: false, createdAt: { $gte: past24h } }),
      User.countDocuments({ isDeleted: false, createdAt: { $gte: past7d } }),
      User.countDocuments({ isDeleted: false, createdAt: { $gte: past30d } }),
      User.countDocuments({ isDeleted: true }),
    ]);

    return {
      totalUsers,
      activeUsers,
      inactiveUsers,
      suspendedUsers,
      pendingUsers,
      verifiedUsers,
      unverifiedUsers,
      premiumUsers,
      freeUsers,
      newUsers24h,
      newUsers7d,
      newUsers30d,
      deletedUsers,
    };
  }

  /**
   * Get activity summary, files, jobs, and history for a specific user
   */
  public async getUserActivitySummary(userId: string): Promise<UserActivitySummary> {
    const [
      totalHistoryCount,
      totalFilesCount,
      totalJobsCount,
      totalActivityLogsCount,
      recentActivitiesRaw,
      recentJobsRaw,
      recentFilesRaw,
      userDoc,
    ] = await Promise.all([
      History.countDocuments({ userId, isDeleted: false }),
      File.countDocuments({ userId, isDeleted: false }),
      ProcessingJob.countDocuments({ userId, isDeleted: false }),
      ActivityLog.countDocuments({ userId, isDeleted: false }),
      ActivityLog.find({ userId, isDeleted: false }).sort({ createdAt: -1 }).limit(5).exec(),
      ProcessingJob.find({ userId, isDeleted: false }).sort({ createdAt: -1 }).limit(5).exec(),
      File.find({ userId, isDeleted: false }).sort({ createdAt: -1 }).limit(5).exec(),
      User.findById(userId).select('lastLogin').exec(),
    ]);

    const recentActivities: UserActivityItemSummary[] = recentActivitiesRaw.map((act) => ({
      id: act._id ? String(act._id) : '',
      action: act.action,
      ip: act.ip,
      status: act.status,
      timestamp: (act as unknown as { createdAt: Date }).createdAt || new Date(),
    }));

    const recentJobs: UserJobItemSummary[] = recentJobsRaw.map((job) => ({
      id: job._id ? String(job._id) : '',
      jobType: job.jobType,
      status: job.status,
      createdAt: (job as unknown as { createdAt: Date }).createdAt || new Date(),
    }));

    const recentFiles: UserFileItemSummary[] = recentFilesRaw.map((file) => ({
      id: file._id ? String(file._id) : '',
      originalName: file.originalName,
      size: file.size,
      mimeType: file.mimeType,
      createdAt: (file as unknown as { createdAt: Date }).createdAt || new Date(),
    }));

    return {
      totalHistoryCount,
      totalFilesCount,
      totalJobsCount,
      totalActivityLogsCount,
      lastActiveDate: userDoc?.lastLogin || null,
      recentActivities,
      recentJobs,
      recentFiles,
    };
  }

  /**
   * Bulk update status for multiple user IDs
   */
  public async bulkUpdateStatus(userIds: string[], status: UserStatus): Promise<number> {
    const result = await User.updateMany(
      { _id: { $in: userIds }, isDeleted: false },
      { $set: { status } }
    ).exec();
    return result.modifiedCount || 0;
  }

  /**
   * Bulk soft delete multiple users
   */
  public async bulkSoftDelete(userIds: string[]): Promise<number> {
    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { $set: { isDeleted: true, deletedAt: new Date(), status: 'inactive' } }
    ).exec();
    return result.modifiedCount || 0;
  }

  /**
   * Bulk restore soft deleted users
   */
  public async bulkRestore(userIds: string[]): Promise<number> {
    const result = await User.updateMany(
      { _id: { $in: userIds }, isDeleted: true },
      { $set: { isDeleted: false, deletedAt: null, status: 'active' } }
    ).exec();
    return result.modifiedCount || 0;
  }

  /**
   * Bulk update role for multiple users
   */
  public async bulkUpdateRole(userIds: string[], role: UserRole): Promise<number> {
    const result = await User.updateMany(
      { _id: { $in: userIds }, isDeleted: false },
      { $set: { role } }
    ).exec();
    return result.modifiedCount || 0;
  }

  /**
   * Get all users matching filter for export
   */
  public async getAllUsersForExport(filter?: UserQueryFilter): Promise<IUser[]> {
    const query: Record<string, unknown> = {};
    if (filter?.isDeleted !== undefined) {
      query.isDeleted = filter.isDeleted;
    } else {
      query.isDeleted = false;
    }

    if (filter?.search && filter.search.trim() !== '') {
      const searchRegex = new RegExp(filter.search.trim(), 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    if (filter?.role) {
      query.role = Array.isArray(filter.role) ? { $in: filter.role } : filter.role;
    }

    if (filter?.status) {
      query.status = Array.isArray(filter.status) ? { $in: filter.status } : filter.status;
    }

    return User.find(query).sort({ createdAt: -1 }).exec();
  }
}

export const defaultUsersRepository = new UsersRepository();
