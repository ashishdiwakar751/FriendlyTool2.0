/**
 * Image to PDF Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/image-to-pdf with Multer multipart middleware (max 100 images, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { imageToPdfController } from './image-to-pdf.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/image-to-pdf
 * @desc    Convert images (PNG, JPG, WEBP, BMP, GIF, TIFF) into a PDF document
 * @access  Public / Authenticated
 */
router.post(
  '/image-to-pdf',
  upload.array('files', 100),
  imageToPdfController.convertImagesToPdf
);

export { router as imageToPdfRouter };
export default router;
