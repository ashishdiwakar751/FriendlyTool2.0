/**
 * AI PDF Chat Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ai/chat with Multer multipart middleware (max 100MB)
 * Phase 6.18.4 - AI Chat with PDF
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { optionalAuthenticate } from '../../../auth/middlewares/auth.middleware.js';
import { chatController } from './chat.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ai/chat
 * @desc    Interact with PDF document via AI natural language questions and multi-turn chat
 * @access  Public / Authenticated
 */
router.post(
  '/',
  optionalAuthenticate,
  upload.single('file'),
  chatController.processChat
);

export { router as chatRouter };
export default router;
