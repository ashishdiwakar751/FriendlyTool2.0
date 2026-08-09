/**
 * Global AI Assistant - Route
 * Express Router for /api/v1/ai/assistant
 * Phase 8.7 — AI Assistant
 */

import { Router } from 'express';
import multer from 'multer';
import { assistantController } from './assistant.controller.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size
  },
});

/**
 * @route   POST /api/v1/ai/assistant
 * @desc    Main AI Assistant orchestration endpoint supporting prompt & file attachments
 * @access  Public / Authenticated
 */
router.post('/', upload.any(), assistantController.assistant);

/**
 * @route   POST /api/v1/ai/assistant/stream
 * @desc    SSE streaming AI Assistant endpoint
 * @access  Public / Authenticated
 */
router.post('/stream', upload.any(), assistantController.streamAssistant);

/**
 * @route   GET /api/v1/ai/assistant/sessions
 * @desc    List user assistant sessions
 * @access  Public / Authenticated
 */
router.get('/sessions', assistantController.listSessions);

/**
 * @route   GET /api/v1/ai/assistant/sessions/:sessionId
 * @desc    Get session history and messages
 * @access  Public / Authenticated
 */
router.get('/sessions/:sessionId', assistantController.getSession);

/**
 * @route   DELETE /api/v1/ai/assistant/sessions/:sessionId
 * @desc    Delete an assistant session and its message history
 * @access  Public / Authenticated
 */
router.delete('/sessions/:sessionId', assistantController.deleteSession);

/**
 * @route   POST /api/v1/ai/assistant/export
 * @desc    Export conversation transcript in json, markdown, or txt format
 * @access  Public / Authenticated
 */
router.post('/export', assistantController.exportConversation);

export default router;
export const assistantRouter = router;
