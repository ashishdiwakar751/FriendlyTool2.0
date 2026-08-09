import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { googleAuthUrlOptionsSchema } from '../validators/google.schema.js';
import { googleLoginController } from '../controller/google-login.controller.js';

const router = Router();

/**
 * @route   GET /api/v1/auth/google
 * @desc    Initiate Google OAuth 2.0 login flow with state & PKCE
 * @access  Public
 */
router.get(
  '/google',
  validateRequest(z.object({ query: googleAuthUrlOptionsSchema.optional() })),
  googleLoginController.initiateGoogleLogin
);

export default router;
