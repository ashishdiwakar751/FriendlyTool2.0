/**
 * AI PDF Explain Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ai/explain with Multer multipart middleware (max 100MB)
 * Phase 6.18.5 - AI Explain PDF
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { optionalAuthenticate } from '../../../auth/middlewares/auth.middleware.js';
import { explainController } from './explain.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ai/explain
 * @desc    Generate AI explanations for difficult concepts in PDF documents
 * @access  Public / Authenticated
 */
router.post(
  '/',
  optionalAuthenticate,
  upload.single('file'),
  explainController.processExplain
);

export { router as explainRouter };
export default router;
