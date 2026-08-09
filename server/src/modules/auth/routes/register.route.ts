import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { registerSchema } from '../validators/auth.schema.js';
import { registerController } from '../controller/register.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user account
 * @access  Public
 */
router.post(
  '/register',
  validateRequest(z.object({ body: registerSchema })),
  registerController.register
);

export default router;
