/**
 * Admin Dashboard - Routes
 * Router mapping for Admin Dashboard endpoints:
 * GET /api/v1/admin/dashboard
 * GET /api/v1/admin/dashboard/charts
 * GET /api/v1/admin/dashboard/system
 * GET /api/v1/admin/dashboard/activity
 * Phase 9.2 — Admin Dashboard
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { authorizeMinimumRole } from '../../auth/middlewares/role.middleware.js';
import { defaultDashboardController } from './dashboard.controller.js';

const router = Router();

// Middleware protection: Authentication + Admin Minimum Role required
router.use(authenticate, authorizeMinimumRole('admin'));

/**
 * @route   GET /api/v1/admin/dashboard
 * @desc    Get complete admin dashboard summary
 * @access  Private (Admin)
 */
router.get('/', defaultDashboardController.getDashboard);

/**
 * @route   GET /api/v1/admin/dashboard/charts
 * @desc    Get dashboard charts & time-series analytics
 * @access  Private (Admin)
 */
router.get('/charts', defaultDashboardController.getCharts);

/**
 * @route   GET /api/v1/admin/dashboard/system
 * @desc    Get system overview, load, and health metrics
 * @access  Private (Admin)
 */
router.get('/system', defaultDashboardController.getSystem);

/**
 * @route   GET /api/v1/admin/dashboard/activity
 * @desc    Get recent user & system activity logs
 * @access  Private (Admin)
 */
router.get('/activity', defaultDashboardController.getActivity);

export default router;
