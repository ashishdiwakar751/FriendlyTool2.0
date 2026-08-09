/**
 * PDF Redaction Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/security/redact with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { redactController } from './redact.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/security/redact
 * @desc    Permanently redact text, images, coordinates, pages, and metadata from PDF document
 * @access  Public / Authenticated
 */
router.post(
  '/redact',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  redactController.redactPdf
);

export { router as redactRouter };
export default router;
