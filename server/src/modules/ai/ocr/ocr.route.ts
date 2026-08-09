/**
 * Global OCR Pipeline - Express Route Definition
 * Exposes POST /api/v1/ai/ocr with Multer memory storage (max 100MB)
 * Supports multipart/form-data and application/json requests.
 * Phase 8.3 — OCR Pipeline
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { ocrController } from './ocr.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max limit for batch/large file uploads
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/ai/ocr
 * @desc    Execute Global OCR Pipeline supporting PDF, Images, Video Frames, Camera Capture & Scanned Documents
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.any(),
  ocrController.process
);

export { router as globalOcrRouter };
export default router;
