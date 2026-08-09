import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import {
  getUserHistory,
  getHistoryById,
  deleteHistory,
  getDashboardOverview,
  getUserActivities,
  getUsageStats,
  getStorageBreakdown,
  getToolShortcuts,
  getQueueStatus,
} from '../controller/history.controller.js';

const router = Router();

router.use(authenticate);

/**
 * @route   GET /api/v1/history
 * @desc    Get user's operation history (Authenticated)
 */
router.get('/', getUserHistory);

/**
 * @route   GET /api/v1/history/stats/overview
 * @desc    Get dashboard overview metrics
 */
router.get('/stats/overview', getDashboardOverview);

/**
 * @route   GET /api/v1/history/stats/usage
 * @desc    Get time-series usage statistics for charts
 */
router.get('/stats/usage', getUsageStats);

/**
 * @route   GET /api/v1/history/stats/storage
 * @desc    Get storage breakdown per file type category
 */
router.get('/stats/storage', getStorageBreakdown);

/**
 * @route   GET /api/v1/history/activities
 * @desc    Get recent user activity audit log entries
 */
router.get('/activities', getUserActivities);

/**
 * @route   GET /api/v1/history/tools
 * @desc    Get active tool shortcuts & usage counts
 */
router.get('/tools', getToolShortcuts);

/**
 * @route   GET /api/v1/history/queue
 * @desc    Get active user processing queue status
 */
router.get('/queue', getQueueStatus);

/**
 * @route   GET /api/v1/history/:id
 * @desc    Get specific history log details
 */
router.get('/:id', getHistoryById);

/**
 * @route   DELETE /api/v1/history/:id
 * @desc    Soft-delete history record
 */
router.delete('/:id', deleteHistory);

export { router as historyRouter };
export default router;

