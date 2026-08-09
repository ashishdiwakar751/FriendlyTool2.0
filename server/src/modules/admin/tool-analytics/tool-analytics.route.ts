/**
 * Admin Tool Analytics - Routes
 * Router mapping for Admin Tool Analytics endpoints:
 * GET /api/v1/admin/tool-analytics
 * GET /api/v1/admin/tool-analytics/trends
 * GET /api/v1/admin/tool-analytics/tools
 * GET /api/v1/admin/tool-analytics/providers
 * GET /api/v1/admin/tool-analytics/export
 * Phase 9.4 — Tool Analytics
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { authorizeMinimumRole } from '../../auth/middlewares/role.middleware.js';
import { defaultToolAnalyticsController } from './tool-analytics.controller.js';

const router = Router();

// Middleware protection: Authentication + Admin Minimum Role required
router.use(authenticate, authorizeMinimumRole('admin'));

/**
 * @route   GET /api/v1/admin/tool-analytics
 * @desc    Get complete admin tool analytics summary
 * @access  Private (Admin)
 */
router.get('/', defaultToolAnalyticsController.getAnalyticsSummary);

/**
 * @route   GET /api/v1/admin/tool-analytics/trends
 * @desc    Get usage trends (daily, weekly, monthly, yearly) and predictive forecasts
 * @access  Private (Admin)
 */
router.get('/trends', defaultToolAnalyticsController.getTrends);

/**
 * @route   GET /api/v1/admin/tool-analytics/tools
 * @desc    Get top/least used tools, detailed stats, user-wise usage, and storage distribution
 * @access  Private (Admin)
 */
router.get('/tools', defaultToolAnalyticsController.getTools);

/**
 * @route   GET /api/v1/admin/tool-analytics/providers
 * @desc    Get AI provider statistics, latency, tokens, cost estimates, and category metrics
 * @access  Private (Admin)
 */
router.get('/providers', defaultToolAnalyticsController.getProviders);

/**
 * @route   GET /api/v1/admin/tool-analytics/export
 * @desc    Export tool analytics report in CSV, Excel, or PDF format
 * @access  Private (Admin)
 */
router.get('/export', defaultToolAnalyticsController.exportAnalytics);

export default router;
