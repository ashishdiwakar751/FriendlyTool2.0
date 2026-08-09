/**
 * AI PDF Quiz Generator Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ai/quiz with Multer multipart middleware (max 100MB)
 * Phase 6.18.7 - AI Quiz Generator
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { optionalAuthenticate } from '../../../auth/middlewares/auth.middleware.js';
import { quizController } from './quiz.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ai/quiz
 * @desc    Generate AI-powered quizzes, answer keys, and explanations from PDF documents
 * @access  Public / Authenticated
 */
router.post(
  '/',
  optionalAuthenticate,
  upload.single('file'),
  quizController.processQuiz
);

export { router as quizRouter };
export default router;
