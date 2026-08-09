import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { meController } from '../controller/me.controller.js';

const router = Router();

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current authenticated user profile
 * @access  Private (Authenticated users only)
 */
router.get('/me', authenticate, meController.getMe);

export default router;
