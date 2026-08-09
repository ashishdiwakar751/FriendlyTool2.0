/**
 * PDF to Word (DOCX) Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/pdf-to-word with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { pdfToWordController } from './pdf-to-word.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/pdf-to-word
 * @desc    Convert PDF document pages to Word (DOCX) format
 * @access  Public / Authenticated
 */
router.post(
  '/pdf-to-word',
  upload.single('file'),
  pdfToWordController.convertPdfToWord
);

export { router as pdfToWordRouter };
export default router;
