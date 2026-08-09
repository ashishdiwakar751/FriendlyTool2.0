/**
 * Split PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/split with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { splitController } from './split.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/split
 * @desc    Split a PDF document into multiple files (Every Page, Page Range, or Custom Pages)
 * @access  Public / Authenticated
 */
router.post(
  '/split',
  upload.single('file'),
  splitController.splitPdf
);

export { router as splitRouter };
export default router;
