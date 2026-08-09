/**
 * Admin User Management - Routes
 * Router mapping for Admin User Management endpoints:
 * - GET    /api/v1/admin/users
 * - GET    /api/v1/admin/users/export
 * - POST   /api/v1/admin/users/bulk
 * - GET    /api/v1/admin/users/:id
 * - PATCH  /api/v1/admin/users/:id
 * - PATCH  /api/v1/admin/users/:id/status
 * - PATCH  /api/v1/admin/users/:id/role
 * - POST   /api/v1/admin/users/:id/reset-password
 * - POST   /api/v1/admin/users/:id/logout
 * - DELETE /api/v1/admin/users/:id
 * - POST   /api/v1/admin/users/:id/restore
 * Phase 9.3 — User Management
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { authorizeMinimumRole } from '../../auth/middlewares/role.middleware.js';
import { defaultUsersController } from './users.controller.js';

const router = Router();

// Global Protection Middleware for Admin User routes
router.use(authenticate, authorizeMinimumRole('admin'));

/**
 * @route   GET /api/v1/admin/users
 * @desc    List, search, filter, sort, and paginate users with stats
 * @access  Private (Admin)
 */
router.get('/', defaultUsersController.listUsers);

/**
 * @route   GET /api/v1/admin/users/export
 * @desc    Export users in CSV, Excel, or PDF format
 * @access  Private (Admin)
 */
router.get('/export', defaultUsersController.exportUsers);

/**
 * @route   POST /api/v1/admin/users/bulk
 * @desc    Execute bulk actions on multiple users
 * @access  Private (Admin)
 */
router.post('/bulk', defaultUsersController.bulkAction);

/**
 * @route   GET /api/v1/admin/users/:id
 * @desc    Get user details, activity summary, statistics, and permissions
 * @access  Private (Admin)
 */
router.get('/:id', defaultUsersController.getUserById);

/**
 * @route   PATCH /api/v1/admin/users/:id
 * @desc    Update user profile details
 * @access  Private (Admin)
 */
router.patch('/:id', defaultUsersController.updateUser);

/**
 * @route   PATCH /api/v1/admin/users/:id/status
 * @desc    Update user account status (Activate, Deactivate, Suspend, Pending)
 * @access  Private (Admin)
 */
router.patch('/:id/status', defaultUsersController.updateUserStatus);

/**
 * @route   PATCH /api/v1/admin/users/:id/role
 * @desc    Update user role
 * @access  Private (Admin)
 */
router.patch('/:id/role', defaultUsersController.updateUserRole);

/**
 * @route   POST /api/v1/admin/users/:id/reset-password
 * @desc    Reset user password by admin
 * @access  Private (Admin)
 */
router.post('/:id/reset-password', defaultUsersController.resetPassword);

/**
 * @route   POST /api/v1/admin/users/:id/logout
 * @desc    Force logout user (invalidate sessions)
 * @access  Private (Admin)
 */
router.post('/:id/logout', defaultUsersController.forceLogout);

/**
 * @route   DELETE /api/v1/admin/users/:id
 * @desc    Soft delete user account
 * @access  Private (Admin)
 */
router.delete('/:id', defaultUsersController.deleteUser);

/**
 * @route   POST /api/v1/admin/users/:id/restore
 * @desc    Restore soft-deleted user account
 * @access  Private (Admin)
 */
router.post('/:id/restore', defaultUsersController.restoreUser);

export default router;
