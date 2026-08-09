/**
 * Admin File Analytics - Routes
 * Router mapping for Admin File Analytics endpoints:
 * GET /api/v1/admin/file-analytics
 * GET /api/v1/admin/file-analytics/storage
 * GET /api/v1/admin/file-analytics/downloads
 * GET /api/v1/admin/file-analytics/trends
 * GET /api/v1/admin/file-analytics/export
 * Phase 9.5 — File Analytics
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { authorizeMinimumRole } from '../../auth/middlewares/role.middleware.js';
import { defaultFileAnalyticsController } from './file-analytics.controller.js';

const router = Router();

// Middleware protection: Authentication + Admin Minimum Role required
router.use(authenticate, authorizeMinimumRole('admin'));

/**
 * @route   GET /api/v1/admin/file-analytics
 * @desc    Get complete admin file analytics summary
 * @access  Private (Admin)
 */
router.get('/', defaultFileAnalyticsController.getAnalyticsSummary);

/**
 * @route   GET /api/v1/admin/file-analytics/storage
 * @desc    Get detailed storage usage, duplicate detection, user/tool consumption & archive statistics
 * @access  Private (Admin)
 */
router.get('/storage', defaultFileAnalyticsController.getStorageAnalytics);

/**
 * @route   GET /api/v1/admin/file-analytics/downloads
 * @desc    Get download statistics, top downloaded files, and download-to-upload ratios
 * @access  Private (Admin)
 */
router.get('/downloads', defaultFileAnalyticsController.getDownloadAnalytics);

/**
 * @route   GET /api/v1/admin/file-analytics/trends
 * @desc    Get daily/weekly upload trends, storage growth, and future archival forecasts
 * @access  Private (Admin)
 */
router.get('/trends', defaultFileAnalyticsController.getTrends);

/**
 * @route   GET /api/v1/admin/file-analytics/export
 * @desc    Export file analytics report in CSV, Excel, or PDF format
 * @access  Private (Admin)
 */
router.get('/export', defaultFileAnalyticsController.exportAnalytics);

export default router;
