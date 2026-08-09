import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { verifyEmailSchema } from '../validators/auth.schema.js';
import { emailVerificationController } from '../controller/email-verification.controller.js';

const router = Router();

const generateVerificationTokenSchema = z.object({
  email: z
    .string({ required_error: 'Email address is required' })
    .trim()
    .toLowerCase()
    .email('Invalid email address format'),
});

/**
 * @route   POST /api/v1/auth/verify-email
 * @desc    Verify email address using verification token
 * @access  Public
 */
router.post(
  '/verify-email',
  validateRequest(z.object({ body: verifyEmailSchema })),
  emailVerificationController.verifyEmail
);

/**
 * @route   POST /api/v1/auth/generate-verification-token
 * @desc    Generate email verification token for an unverified user
 * @access  Public
 */
router.post(
  '/generate-verification-token',
  validateRequest(z.object({ body: generateVerificationTokenSchema })),
  emailVerificationController.generateVerificationToken
);

export default router;
