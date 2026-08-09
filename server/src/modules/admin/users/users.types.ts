/**
 * Admin User Management - Types & Definitions
 * Phase 9.3 — User Management
 */

import type { IUser, UserRole, UserStatus, UserLanguage, UserTheme } from '../../../interfaces/user.interface.js';

export interface UserQueryFilter {
  search?: string;
  role?: UserRole | UserRole[];
  status?: UserStatus | UserStatus[];
  isVerified?: boolean;
  isPremium?: boolean;
  isDeleted?: boolean;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  suspendedUsers: number;
  pendingUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  premiumUsers: number;
  freeUsers: number;
  newUsers24h: number;
  newUsers7d: number;
  newUsers30d: number;
  deletedUsers: number;
}

export interface UserActivityItemSummary {
  id: string;
  action: string;
  ip: string;
  status: string;
  timestamp: Date;
}

export interface UserJobItemSummary {
  id: string;
  jobType: string;
  status: string;
  createdAt: Date;
}

export interface UserFileItemSummary {
  id: string;
  originalName: string;
  size: number;
  mimeType: string;
  createdAt: Date;
}

export interface UserActivitySummary {
  totalHistoryCount: number;
  totalFilesCount: number;
  totalJobsCount: number;
  totalActivityLogsCount: number;
  lastActiveDate: Date | null;
  recentActivities: UserActivityItemSummary[];
  recentJobs: UserJobItemSummary[];
  recentFiles: UserFileItemSummary[];
}

export type SafeUser = Omit<
  IUser,
  | 'password'
  | 'emailVerificationToken'
  | 'passwordResetToken'
  | 'passwordResetExpires'
  | 'emailVerificationExpires'
> & {
  _id: string;
};

export interface UserSessionSummary {
  id: string;
  lastLogin: Date | null;
  loginProvider: string;
  status: string;
  isCurrentSession?: boolean;
}

export interface UserDetailResponse {
  user: SafeUser;
  stats: UserActivitySummary;
  permissions: string[];
  sessions: UserSessionSummary[];
}

export interface UpdateUserProfileDto {
  name?: string;
  email?: string;
  language?: UserLanguage;
  theme?: UserTheme;
  isVerified?: boolean;
  isPremium?: boolean;
}

export interface UpdateUserStatusDto {
  status: UserStatus;
  reason?: string;
}

export interface UpdateUserRoleDto {
  role: UserRole;
  reason?: string;
}

export interface ResetPasswordDto {
  newPassword?: string;
  sendEmail?: boolean;
  forceChangeOnNextLogin?: boolean;
}

export type BulkActionType = 'suspend' | 'activate' | 'deactivate' | 'delete' | 'restore' | 'update_role';

export interface BulkActionDto {
  action: BulkActionType;
  userIds: string[];
  targetRole?: UserRole;
  reason?: string;
}

export interface BulkActionResult {
  total: number;
  successful: number;
  failed: number;
  details: Array<{
    userId: string;
    success: boolean;
    error?: string;
  }>;
}

export interface UserExportOptions {
  format: 'csv' | 'excel' | 'pdf';
  filter?: UserQueryFilter;
  fields?: string[];
}
