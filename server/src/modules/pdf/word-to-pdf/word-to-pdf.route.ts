/**
 * Word (DOCX) to PDF Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/word-to-pdf with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { wordToPdfController } from './word-to-pdf.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/word-to-pdf
 * @desc    Convert Word (DOCX) document to PDF format
 * @access  Public / Authenticated
 */
router.post(
  '/word-to-pdf',
  upload.single('file'),
  wordToPdfController.convertWordToPdf
);

export { router as wordToPdfRouter };
export default router;
