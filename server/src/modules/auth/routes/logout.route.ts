import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { logoutController } from '../controller/logout.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user and clear secure authentication cookies
 * @access  Private (Authenticated users only)
 */
router.post('/logout', authenticate, logoutController.logout);

export default router;
