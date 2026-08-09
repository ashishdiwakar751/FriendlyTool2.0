import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { googleCallbackQuerySchema } from '../validators/google.schema.js';
import { googleCallbackController } from '../controller/google-callback.controller.js';

const router = Router();

/**
 * @route   GET /api/v1/auth/google/callback
 * @desc    Handle Google OAuth 2.0 redirect callback, state/PKCE validation & authentication
 * @access  Public
 */
router.get(
  '/google/callback',
  validateRequest(z.object({ query: googleCallbackQuerySchema })),
  googleCallbackController.handleCallback
);

router.post(
  '/google/callback',
  googleCallbackController.handleCallback
);

export default router;
