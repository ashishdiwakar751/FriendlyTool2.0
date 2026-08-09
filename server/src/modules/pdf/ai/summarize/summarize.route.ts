/**
 * AI PDF Summarizer Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ai/summarize with Multer multipart middleware (max 100MB)
 * Phase 6.18.2 - AI PDF Summarizer
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { optionalAuthenticate } from '../../../auth/middlewares/auth.middleware.js';
import { summarizeController } from './summarize.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ai/summarize
 * @desc    Generate AI-powered summaries from PDF documents supporting multiple styles and providers
 * @access  Public / Authenticated
 */
router.post(
  '/',
  optionalAuthenticate,
  upload.single('file'),
  summarizeController.processSummarize
);

export { router as summarizeRouter };
export default router;
