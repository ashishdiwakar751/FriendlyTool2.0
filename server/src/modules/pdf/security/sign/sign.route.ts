/**
 * PDF Digital Signature Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/security/sign with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { signController } from './sign.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/security/sign
 * @desc    Digitally sign a PDF document using a PKCS#12 cryptographic certificate
 * @access  Public / Authenticated
 */
router.post(
  '/sign',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
    { name: 'certificate', maxCount: 1 },
    { name: 'cert', maxCount: 1 },
    { name: 'pfx', maxCount: 1 },
  ]),
  signController.signPdf
);

export { router as signRouter };
export default router;
