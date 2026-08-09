/**
 * PowerPoint (PPTX) to PDF Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/powerpoint-to-pdf with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { powerpointToPdfController } from './powerpoint-to-pdf.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/powerpoint-to-pdf
 * @desc    Convert PowerPoint (PPTX) presentation to PDF format
 * @access  Public / Authenticated
 */
router.post(
  '/powerpoint-to-pdf',
  upload.single('file'),
  powerpointToPdfController.convertPowerPointToPdf
);

export { router as powerpointToPdfRouter };
export default router;
