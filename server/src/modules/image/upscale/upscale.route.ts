/**
 * Image AI Upscale Tool - Express Route Definition
 * Exposes POST /api/v1/image/upscale with Multer multipart middleware (max 100MB per file)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { upscaleImageController } from './upscale.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/upscale
 * @desc    AI Image Upscaling Tool (2x, 4x, 8x, Custom Scale across Standard, Photo, Portrait, Anime, Artwork, Text, Low Resolution Recovery modes)
 * @access  Public / Authenticated
 */
router.post(
  '/upscale',
  upload.any(),
  upscaleImageController.upscaleImage
);

export { router as upscaleImageRouter };
export default router;
