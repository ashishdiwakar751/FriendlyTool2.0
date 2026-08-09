/**
 * Image Convert Tool - Express Route Definition
 * Exposes POST /api/v1/image/convert with Multer multipart middleware (max 100MB per file)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { convertImageController } from './convert.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/convert
 * @desc    Convert image format (PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF, GIF, SVG, HEIC to PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF, GIF, PDF, SVG)
 * @access  Public / Authenticated
 */
router.post(
  '/convert',
  upload.any(),
  convertImageController.convertImage
);

export { router as convertImageRouter };
export default router;
