/**
 * Extract Pages PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/extract with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { extractController } from './extract.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/extract
 * @desc    Extract pages from a PDF document (Single Page, Multiple Pages, Page Range, or Mixed)
 * @access  Public / Authenticated
 */
router.post(
  '/extract',
  upload.single('file'),
  extractController.extractPages
);

export { router as extractRouter };
export default router;
