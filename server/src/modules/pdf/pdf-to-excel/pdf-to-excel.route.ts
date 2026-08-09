/**
 * PDF to Excel (XLSX) Converter Tool - Express Route Definition
 * Exposes POST /api/v1/pdf/pdf-to-excel with Multer multipart middleware (single file, max 100MB)
 */

import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { pdfToExcelController } from './pdf-to-excel.controller.js';

const router = Router();

// Configure Multer in-memory storage with 100 MB max size limit
const upload = createMemoryMulter({
  maxSizeBytes: 100 * 1024 * 1024, // 100MB
});

/**
 * @route   POST /api/v1/pdf/pdf-to-excel
 * @desc    Convert PDF tables and data to Excel (XLSX) format
 * @access  Public / Authenticated
 */
router.post(
  '/pdf-to-excel',
  upload.single('file'),
  pdfToExcelController.convertPdfToExcel
);

export { router as pdfToExcelRouter };
export default router;
