/**
 * Global Translation Engine - Express Route Definition
 * Exposes POST /api/v1/ai/translation with Multer memory storage (max 100MB)
 * Supports multipart/form-data and application/json requests.
 * Phase 8.4 — Translation Engine
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { translationController } from './translation.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max limit for batch/large file uploads
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/ai/translation
 * @desc    Execute Global Translation Engine supporting text, PDF, Images, OCR, and multi-document payloads
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.any(),
  translationController.process
);

export { router as globalTranslationRouter };
export default router;
