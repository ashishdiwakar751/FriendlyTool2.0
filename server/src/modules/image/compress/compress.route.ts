/**
 * Image Compression Tool - Express Route Definition
 * Exposes POST /api/v1/image/compress with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { compressImageController } from './compress.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/compress
 * @desc    Compress an image (PNG, JPG, WEBP, AVIF, BMP, TIFF, GIF) with configurable modes & quality
 * @access  Public / Authenticated
 */
router.post(
  '/compress',
  upload.single('file'),
  compressImageController.compressImage
);

export { router as compressImageRouter };
export default router;
