/**
 * Image Crop Tool - Express Route Definition
 * Exposes POST /api/v1/image/crop with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { cropImageController } from './crop.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/crop
 * @desc    Crop an image (PNG, JPG, WEBP, AVIF, BMP, TIFF, GIF, SVG) with configurable modes & coordinates
 * @access  Public / Authenticated
 */
router.post(
  '/crop',
  upload.single('file'),
  cropImageController.cropImage
);

export { router as cropImageRouter };
export default router;
