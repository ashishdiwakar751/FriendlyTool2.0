/**
 * Unlock PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/security/unlock with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { unlockController } from './unlock.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/security/unlock
 * @desc    Remove password protection and decrypt a PDF document
 * @access  Public / Authenticated
 */
router.post(
  '/unlock',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  unlockController.unlockPdf
);

export { router as unlockRouter };
export default router;
