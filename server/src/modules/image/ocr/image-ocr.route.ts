/**
 * Image OCR Tool - Express Route Definition
 * Exposes POST /api/v1/image/ocr with Multer multipart middleware (max 100MB limit)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { imageOcrController } from './image-ocr.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max file size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/image/ocr
 * @desc    Image OCR Tool (Text extraction across Tesseract, Google Vision, Azure Doc Intelligence, AWS Textract, PaddleOCR, EasyOCR)
 * @access  Public / Authenticated
 */
router.post(
  '/ocr',
  upload.any(),
  imageOcrController.processImageOcr
);

export { router as imageOcrRouter };
export default router;
