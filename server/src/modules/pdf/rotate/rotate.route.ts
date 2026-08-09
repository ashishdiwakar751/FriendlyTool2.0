/**
 * Rotate PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/rotate with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { rotateController } from './rotate.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/rotate
 * @desc    Rotate requested pages in a PDF document by 90°, 180°, or 270° (clockwise or counter-clockwise)
 * @access  Public / Authenticated
 */
router.post(
  '/rotate',
  upload.single('file'),
  rotateController.rotatePdf
);

export { router as rotateRouter };
export default router;
