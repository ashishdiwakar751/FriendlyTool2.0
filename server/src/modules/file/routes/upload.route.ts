import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { createMemoryMulter } from '../utils/multer.util.js';
import { MAX_FILE_SIZE_BYTES } from '../constants/upload.constants.js';
import { uploadController } from '../controller/upload.controller.js';

const router = Router();

// Configure Multer instance with memory storage and 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: MAX_FILE_SIZE_BYTES,
});

/**
 * @route   POST /api/v1/files/upload
 * @desc    Single file upload endpoint (Authenticated)
 * @access  Private
 */
router.post(
  '/upload',
  authenticate,
  upload.single('file'),
  uploadController.uploadSingle
);

/**
 * @route   POST /api/v1/files/upload-multiple
 * @desc    Multiple files batch upload endpoint (Authenticated, max 10 files)
 * @access  Private
 */
router.post(
  '/upload-multiple',
  authenticate,
  upload.array('files', 10),
  uploadController.uploadMultiple
);

export { router as uploadRouter };
export default router;
