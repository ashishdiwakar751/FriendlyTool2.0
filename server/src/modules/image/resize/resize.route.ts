/**
 * Image Resize Tool - Express Route Definition
 * Exposes POST /api/v1/image/resize with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { resizeImageController } from './resize.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/resize
 * @desc    Resize an image (PNG, JPG, WEBP, AVIF, BMP, TIFF, GIF, SVG) with configurable modes & dimensions
 * @access  Public / Authenticated
 */
router.post(
  '/resize',
  upload.single('file'),
  resizeImageController.resizeImage
);

export { router as resizeImageRouter };
export default router;
