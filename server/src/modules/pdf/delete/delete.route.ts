/**
 * Delete Pages PDF Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/delete-pages with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { deleteController } from './delete.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/delete-pages
 * @desc    Delete specified pages from a PDF document (Single Page, Multiple Pages, Page Range, or Mixed)
 * @access  Public / Authenticated
 */
router.post(
  '/delete-pages',
  upload.single('file'),
  deleteController.deletePages
);

export { router as deleteRouter };
export default router;
