/**
 * Global Summarization Engine - Route
 * Express Route for POST /api/v1/ai/summarization
 * Phase 8.5 — Summarization Engine
 */

import { Router } from 'express';
import multer from 'multer';
import { summarizationController } from './summarization.controller.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
});

/**
 * @route   POST /api/v1/ai/summarization
 * @desc    Generate summary from text or uploaded documents
 * @access  Public / Authenticated
 */
router.post(
  '/',
  upload.any(),
  summarizationController.process
);

export default router;
export const summarizationRouter = router;
