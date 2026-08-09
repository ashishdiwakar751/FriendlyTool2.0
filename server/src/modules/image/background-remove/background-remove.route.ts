/**
 * Image Background Remove Tool - Express Route Definition
 * Exposes POST /api/v1/image/background-remove with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { backgroundRemoveController } from './background-remove.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/background-remove
 * @desc    Remove background from image (PNG, JPG, JPEG, WEBP, AVIF, BMP, TIFF, GIF) with AI modes & alpha refinement
 * @access  Public / Authenticated
 */
router.post(
  '/background-remove',
  upload.single('file'),
  backgroundRemoveController.removeBackground
);

export { router as backgroundRemoveRouter };
export default router;
