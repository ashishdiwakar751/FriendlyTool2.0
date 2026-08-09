/**
 * Merge PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/merge with Multer multipart middleware (min 2, max 20 files, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { mergeController } from './merge.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/merge
 * @desc    Merge multiple PDF files (2 to 20 PDFs) into a single PDF
 * @access  Public / Authenticated
 */
router.post(
  '/merge',
  upload.array('files', 20),
  mergeController.mergePdf
);

export { router as mergeRouter };
export default router;
