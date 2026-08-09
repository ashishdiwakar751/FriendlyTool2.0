/**
 * Image Background Change Tool - Express Route Definition
 * Exposes POST /api/v1/image/background-change with Multer multipart middleware (max 100MB per file)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { backgroundChangeController } from './background-change.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/background-change
 * @desc    Change image background (PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF, GIF) with transparent, solid, gradient, image, blur, pattern, or custom background
 * @access  Public / Authenticated
 */
router.post(
  '/background-change',
  upload.any(),
  backgroundChangeController.changeBackground
);

export { router as backgroundChangeRouter };
export default router;
