/**
 * Compress PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/compress with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { compressController } from './compress.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/compress
 * @desc    Compress a PDF document by reducing file size according to compression level
 * @access  Public / Authenticated
 */
router.post(
  '/compress',
  upload.single('file'),
  compressController.compressPdf
);

export { router as compressRouter };
export default router;
