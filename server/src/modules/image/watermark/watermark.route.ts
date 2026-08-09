/**
 * Image Watermark Tool - Express Route Definition
 * Exposes POST /api/v1/image/watermark with Multer multipart middleware (max 100MB per file)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { watermarkImageController } from './watermark.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/watermark
 * @desc    Apply Text or Image Watermark (PNG, JPG, WEBP, AVIF, BMP, TIFF, GIF, SVG)
 * @access  Public / Authenticated
 */
router.post(
  '/watermark',
  upload.any(),
  watermarkImageController.applyWatermark
);

export { router as watermarkImageRouter };
export default router;
