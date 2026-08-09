import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { defaultInAppController } from './in-app.controller.js';

const router = Router();

// Require authentication for all in-app notification routes
router.use(authenticate);

/**
 * @route   POST /api/v1/notification/in-app/send
 * @desc    Send an immediate, queued, or broadcast in-app notification
 * @access  Private
 */
router.post('/send', defaultInAppController.sendNotification);

/**
 * @route   PATCH /api/v1/notification/in-app/read-all
 * @desc    Mark all unread in-app notifications for recipient as read
 * @access  Private
 */
router.patch('/read-all', defaultInAppController.markAllAsRead);

/**
 * @route   GET /api/v1/notification/in-app
 * @desc    List in-app notifications with filtering, search, and pagination
 * @access  Private
 */
router.get('/', defaultInAppController.getNotifications);

/**
 * @route   GET /api/v1/notification/in-app/:id
 * @desc    Get details of a single in-app notification
 * @access  Private
 */
router.get('/:id', defaultInAppController.getNotificationById);

/**
 * @route   PATCH /api/v1/notification/in-app/:id/read
 * @desc    Mark a single in-app notification as read
 * @access  Private
 */
router.patch('/:id/read', defaultInAppController.markAsRead);

/**
 * @route   PATCH /api/v1/notification/in-app/:id/archive
 * @desc    Archive a single in-app notification
 * @access  Private
 */
router.patch('/:id/archive', defaultInAppController.archiveNotification);

/**
 * @route   DELETE /api/v1/notification/in-app/:id
 * @desc    Soft-delete a single in-app notification
 * @access  Private
 */
router.delete('/:id', defaultInAppController.deleteNotification);

export default router;
export const inAppRouter = router;
