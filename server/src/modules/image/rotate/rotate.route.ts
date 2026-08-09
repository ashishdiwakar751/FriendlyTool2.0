/**
 * Image Rotate Tool - Express Route Definition
 * Exposes POST /api/v1/image/rotate with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { rotateImageController } from './rotate.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/rotate
 * @desc    Rotate an image (PNG, JPG, WEBP, AVIF, BMP, TIFF, GIF, SVG) with angles, auto-orientation, & flips
 * @access  Public / Authenticated
 */
router.post(
  '/rotate',
  upload.single('file'),
  rotateImageController.rotateImage
);

export { router as rotateImageRouter };
export default router;
