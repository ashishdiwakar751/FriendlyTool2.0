import { Router } from 'express';
import { refreshController } from '../controller/refresh.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Refresh Access Token and rotate Refresh Token via HTTP-only Cookies
 * @access  Public (Cookie Authenticated)
 */
router.post('/refresh', refreshController.refreshToken);

export default router;
