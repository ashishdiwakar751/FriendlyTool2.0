/**
 * Phase 12.2 — Email Notifications
 * Express Router Definitions
 * Declares HTTP endpoints for Phase 12.2 Email Notifications:
 * - POST /send
 * - POST /template
 * - GET  /status/:id
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { defaultEmailController } from './email.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/notification/email/send
 * @desc    Send an email (immediate or queued)
 * @access  Private (Authenticated users)
 */
router.post('/send', authenticate, defaultEmailController.sendEmail);

/**
 * @route   POST /api/v1/notification/email/template
 * @desc    Register a new localized email template
 * @access  Private (Authenticated users)
 */
router.post('/template', authenticate, defaultEmailController.registerTemplate);

/**
 * @route   GET /api/v1/notification/email/status/:id
 * @desc    Get delivery status and audit history of an email log
 * @access  Private (Authenticated users)
 */
router.get('/status/:id', authenticate, defaultEmailController.getEmailStatus);

export default router;
