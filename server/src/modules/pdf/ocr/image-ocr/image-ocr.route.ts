/**
 * Image OCR Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ocr/image with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { imageOcrController } from './image-ocr.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB total max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ocr/image
 * @desc    Extract text from uploaded image(s) using OCR
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.fields([
    { name: 'files[]', maxCount: 100 },
    { name: 'files', maxCount: 100 },
    { name: 'file', maxCount: 100 },
    { name: 'images', maxCount: 100 },
  ]),
  imageOcrController.processImageOcr
);

export { router as imageOcrRouter };
export default router;
