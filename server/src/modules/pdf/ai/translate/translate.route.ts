/**
 * AI PDF Translator Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ai/translate with Multer multipart middleware (max 100MB)
 * Phase 6.18.3 - AI PDF Translator
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { optionalAuthenticate } from '../../../auth/middlewares/auth.middleware.js';
import { translateController } from './translate.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ai/translate
 * @desc    Translate PDF document into target language using AI while preserving structure and formatting
 * @access  Public / Authenticated
 */
router.post(
  '/',
  optionalAuthenticate,
  upload.single('file'),
  translateController.processTranslate
);

export { router as translateRouter };
export default router;
