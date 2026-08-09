/**
 * Global Document Chat Engine - Route
 * Express Router for /api/v1/ai/chat
 * Phase 8.6 — Document Chat Engine
 */

import { Router } from 'express';
import multer from 'multer';
import { chatController } from './chat.controller.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
});

/**
 * @route   POST /api/v1/ai/chat
 * @desc    Main document chat endpoint supporting text & file sources
 * @access  Public / Authenticated
 */
router.post('/', upload.any(), chatController.chat);

/**
 * @route   POST /api/v1/ai/chat/stream
 * @desc    SSE streaming document chat endpoint
 * @access  Public / Authenticated
 */
router.post('/stream', upload.any(), chatController.streamChat);

/**
 * @route   GET /api/v1/ai/chat/sessions
 * @desc    List user chat sessions
 * @access  Public / Authenticated
 */
router.get('/sessions', chatController.listSessions);

/**
 * @route   GET /api/v1/ai/chat/sessions/:sessionId
 * @desc    Get session history and messages
 * @access  Public / Authenticated
 */
router.get('/sessions/:sessionId', chatController.getSession);

/**
 * @route   DELETE /api/v1/ai/chat/sessions/:sessionId
 * @desc    Delete a chat session and its message history
 * @access  Public / Authenticated
 */
router.delete('/sessions/:sessionId', chatController.deleteSession);

export default router;
export const chatRouter = router;
