/**
 * Phase 12.3 — Push Notifications
 * Express Router Definitions
 * Declares HTTP endpoints for Phase 12.3 Push Notifications:
 * - POST /send
 * - POST /register-device
 * - POST /subscribe
 * - POST /unsubscribe
 * - GET  /status/:id
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { defaultPushController } from './push.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/notification/push/send
 * @desc    Send a push notification (immediate, queued, or topic)
 * @access  Private (Authenticated users)
 */
router.post('/send', authenticate, defaultPushController.sendPush);

/**
 * @route   POST /api/v1/notification/push/register-device
 * @desc    Register or update user device token
 * @access  Private (Authenticated users)
 */
router.post('/register-device', authenticate, defaultPushController.registerDevice);

/**
 * @route   POST /api/v1/notification/push/subscribe
 * @desc    Subscribe device token to a topic
 * @access  Private (Authenticated users)
 */
router.post('/subscribe', authenticate, defaultPushController.subscribeToTopic);

/**
 * @route   POST /api/v1/notification/push/unsubscribe
 * @desc    Unsubscribe device token from a topic
 * @access  Private (Authenticated users)
 */
router.post('/unsubscribe', authenticate, defaultPushController.unsubscribeFromTopic);

/**
 * @route   GET /api/v1/notification/push/status/:id
 * @desc    Get delivery status and audit history of a push notification log
 * @access  Private (Authenticated users)
 */
router.get('/status/:id', authenticate, defaultPushController.getPushStatus);

export default router;
