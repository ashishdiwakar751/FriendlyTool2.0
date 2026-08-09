/**
 * Lock PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/security/lock with Multer multipart middleware (max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../../file/utils/multer.util.js';
import { lockController } from './lock.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit per file
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/security/lock
 * @desc    Password-protect and encrypt a PDF document
 * @access  Public / Authenticated
 */
router.post(
  '/lock',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  lockController.lockPdf
);

export { router as lockRouter };
export default router;
