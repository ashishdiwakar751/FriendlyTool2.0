import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../../middlewares/validate.middleware.js';
import { loginSchema } from '../validators/auth.schema.js';
import { loginController } from '../controller/login.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user and return JWT tokens & secure cookies
 * @access  Public
 */
router.post(
  '/login',
  validateRequest(z.object({ body: loginSchema })),
  loginController.login
);

export default router;
