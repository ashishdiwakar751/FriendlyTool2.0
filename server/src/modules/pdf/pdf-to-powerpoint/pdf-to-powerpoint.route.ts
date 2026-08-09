/**
 * PDF to PowerPoint (PPTX) Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/pdf-to-powerpoint with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { pdfToPowerPointController } from './pdf-to-powerpoint.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/pdf-to-powerpoint
 * @desc    Convert PDF document pages to PowerPoint presentation (.pptx)
 * @access  Public / Authenticated
 */
router.post(
  '/pdf-to-powerpoint',
  upload.single('file'),
  pdfToPowerPointController.convertPdfToPowerPoint
);

export { router as pdfToPowerPointRouter };
export default router;
