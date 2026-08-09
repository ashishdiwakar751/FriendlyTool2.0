/**
 * Watermark PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/watermark with Multer multipart middleware (PDF and optional image watermark, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { watermarkController } from './watermark.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/watermark
 * @desc    Apply text or image watermark to specified pages in a PDF document
 * @access  Public / Authenticated
 */
router.post(
  '/watermark',
  upload.fields([
    { name: 'pdfFile', maxCount: 1 },
    { name: 'file', maxCount: 1 },
    { name: 'image', maxCount: 1 },
    { name: 'imageFile', maxCount: 1 },
  ]),
  watermarkController.applyWatermark
);

export { router as watermarkRouter };
export default router;
