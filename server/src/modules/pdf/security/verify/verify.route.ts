/**
 * PDF Digital Signature Verification Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/security/verify with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { verifyController } from './verify.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/security/verify
 * @desc    Verify digital signatures, certificates, and hash integrity in a PDF document
 * @access  Public / Authenticated
 */
router.post(
  '/verify',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  verifyController.verifyPdf
);

export { router as verifyRouter };
export default router;
