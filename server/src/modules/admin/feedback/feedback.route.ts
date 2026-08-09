/**
 * Admin Feedback Management - Routes
 * Router mapping for Admin Feedback Management endpoints:
 * - GET    /api/v1/admin/feedback
 * - GET    /api/v1/admin/feedback/statistics
 * - GET    /api/v1/admin/feedback/export
 * - GET    /api/v1/admin/feedback/:id
 * - PATCH  /api/v1/admin/feedback/:id/status
 * - PATCH  /api/v1/admin/feedback/:id/priority
 * - POST   /api/v1/admin/feedback/:id/reply
 * - POST   /api/v1/admin/feedback/:id/note
 * Phase 9.7 — Feedback Management
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { authorizeMinimumRole } from '../../auth/middlewares/role.middleware.js';
import { defaultFeedbackController } from './feedback.controller.js';

const router = Router();

// Global Protection Middleware for Admin Feedback routes
router.use(authenticate, authorizeMinimumRole('admin'));

/**
 * @route   GET /api/v1/admin/feedback
 * @desc    Get paginated, filtered, searched feedback entries
 * @access  Private (Admin)
 */
router.get('/', defaultFeedbackController.getFeedbackList);

/**
 * @route   GET /api/v1/admin/feedback/statistics
 * @desc    Get feedback statistics, rating breakdowns, tool/user analytics, and sentiment summary
 * @access  Private (Admin)
 */
router.get('/statistics', defaultFeedbackController.getStatistics);

/**
 * @route   GET /api/v1/admin/feedback/export
 * @desc    Export feedback in CSV, Excel, PDF, or JSON format
 * @access  Private (Admin)
 */
router.get('/export', defaultFeedbackController.exportFeedback);

/**
 * @route   GET /api/v1/admin/feedback/:id
 * @desc    Get single feedback detail by ID
 * @access  Private (Admin)
 */
router.get('/:id', defaultFeedbackController.getFeedbackDetails);

/**
 * @route   PATCH /api/v1/admin/feedback/:id/status
 * @desc    Update feedback status (pending, in_progress, reviewed, resolved, rejected, archived)
 * @access  Private (Admin)
 */
router.patch('/:id/status', defaultFeedbackController.updateStatus);

/**
 * @route   PATCH /api/v1/admin/feedback/:id/priority
 * @desc    Update feedback priority (low, medium, high, critical)
 * @access  Private (Admin)
 */
router.patch('/:id/priority', defaultFeedbackController.updatePriority);

/**
 * @route   POST /api/v1/admin/feedback/:id/reply
 * @desc    Add official admin reply to feedback entry
 * @access  Private (Admin)
 */
router.post('/:id/reply', defaultFeedbackController.addReply);

/**
 * @route   POST /api/v1/admin/feedback/:id/note
 * @desc    Add internal administrative note to feedback entry
 * @access  Private (Admin)
 */
router.post('/:id/note', defaultFeedbackController.addNote);

export default router;
