import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { forgotPasswordSchema } from '../validators/auth.schema.js';
import { forgotPasswordController } from '../controller/forgot-password.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Initiate forgot password process by generating a secure reset token
 * @access  Public
 */
router.post(
  '/forgot-password',
  validateRequest(z.object({ body: forgotPasswordSchema })),
  forgotPasswordController.forgotPassword
);

export default router;
