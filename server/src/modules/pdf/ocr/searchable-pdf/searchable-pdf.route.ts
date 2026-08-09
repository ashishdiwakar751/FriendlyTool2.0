/**
 * Searchable PDF Module - Express Route Definition
 * Phase 6.17.4 - Searchable PDF
 * Exposes POST /api/v1/pdf/ocr/searchable-pdf with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { searchablePdfController } from './searchable-pdf.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ocr/searchable-pdf
 * @desc    Convert scanned PDF or image files into a Searchable PDF with invisible OCR text layer
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'files', maxCount: 100 },
    { name: 'files[]', maxCount: 100 },
  ]),
  searchablePdfController.processSearchablePdf
);

export { router as searchablePdfRouter };
export default router;
