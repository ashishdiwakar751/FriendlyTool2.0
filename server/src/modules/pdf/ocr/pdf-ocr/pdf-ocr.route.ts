/**
 * PDF OCR Module - Express Route Definition
 * Exposes POST /api/v1/pdf/ocr/pdf with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { pdfOcrController } from './pdf-ocr.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/ocr/pdf
 * @desc    Extract text from PDF document using OCR
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  pdfOcrController.processPdfOcr
);

export { router as pdfOcrRouter };
export default router;
