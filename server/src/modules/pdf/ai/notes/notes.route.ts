/**
 * AI PDF Notes Generator Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ai/notes with Multer multipart middleware (max 100MB)
 * Phase 6.18.6 - AI Notes Generator
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { optionalAuthenticate } from '../../../auth/middlewares/auth.middleware.js';
import { notesController } from './notes.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ai/notes
 * @desc    Generate AI study notes, revision notes, and outlines from PDF documents
 * @access  Public / Authenticated
 */
router.post(
  '/',
  optionalAuthenticate,
  upload.single('file'),
  notesController.processNotes
);

export { router as notesRouter };
export default router;
