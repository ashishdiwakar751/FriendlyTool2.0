import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { resetPasswordSchema } from '../validators/auth.schema.js';
import { resetPasswordController } from '../controller/reset-password.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset user password using raw reset token
 * @access  Public
 */
router.post(
  '/reset-password',
  validateRequest(z.object({ body: resetPasswordSchema })),
  resetPasswordController.resetPassword
);

export default router;
