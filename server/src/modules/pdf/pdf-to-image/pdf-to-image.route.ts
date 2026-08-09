/**
 * PDF to Image Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/pdf-to-image with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { pdfToImageController } from './pdf-to-image.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/pdf-to-image
 * @desc    Convert PDF document pages into images (PNG, JPG, JPEG, WEBP)
 * @access  Public / Authenticated
 */
router.post(
  '/pdf-to-image',
  upload.single('file'),
  pdfToImageController.convertPdfToImage
);

export { router as pdfToImageRouter };
export default router;
