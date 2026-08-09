/**
 * Google Gemini AI Integration Module - Express Route Definition
 * Exposes POST /api/v1/ai/gemini with Multer memory storage (max 50MB)
 * Supports multipart/form-data and application/json requests.
 * Phase 8.2 - Gemini Integration
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { geminiController } from './gemini.controller.js';

const router = Router();

// Configure Multer in-memory storage with 50 MB max limit for multimodal file attachments
const upload = createMemoryMulter({
  maxSizeBytes: 50 * 1024 * 1024, // 50MB
});

/**
 * @route   POST /api/v1/ai/gemini
 * @desc    Execute Google Gemini AI prompts, streaming, tool calling, and multimodal inputs
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.any(),
  geminiController.execute
);

export { router as geminiRouter };
export default router;
