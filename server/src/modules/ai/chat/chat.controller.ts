/**
 * Global Document Chat Engine - Controller
 * Express HTTP Controller for POST /api/v1/ai/chat
 * Standard ApiResponse format. NEVER exposes internal file paths or secrets.
 * Phase 8.6 — Document Chat Engine
 */

import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ChatService } from './chat.service.js';
import { ChatInputFile, ChatOptions, ChatRequestPayload } from './chat.types.js';

export class ChatController {
  private service: ChatService;

  constructor(service?: ChatService) {
    this.service = service ?? new ChatService();
  }

  /**
   * Main HTTP Handler for POST /api/v1/ai/chat
   * Accepts application/json and multipart/form-data.
   */
  public chat = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { question, sessionId, sources, options } = req.body || {};

    let parsedOptions: ChatOptions = {};
    if (options) {
      parsedOptions = typeof options === 'string' ? JSON.parse(options) : options;
    }

    if (sessionId && !parsedOptions.sessionId) {
      parsedOptions.sessionId = sessionId;
    }

    const payload: ChatRequestPayload = {
      sessionId: parsedOptions.sessionId,
      question: question || req.body?.prompt,
      sources: Array.isArray(sources) ? sources : typeof sources === 'string' ? JSON.parse(sources) : undefined,
      options: parsedOptions,
    };

    const attachedFiles: ChatInputFile[] = [];
    if (req.file) {
      attachedFiles.push({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size || req.file.buffer.length,
      });
    } else if (req.files) {
      if (Array.isArray(req.files)) {
        req.files.forEach((f: Express.Multer.File) => {
          attachedFiles.push({
            buffer: f.buffer,
            mimetype: f.mimetype,
            originalname: f.originalname,
            size: f.size || f.buffer.length,
          });
        });
      } else if (typeof req.files === 'object') {
        Object.values(req.files).forEach((fileArray) => {
          fileArray.forEach((f: Express.Multer.File) => {
            attachedFiles.push({
              buffer: f.buffer,
              mimetype: f.mimetype,
              originalname: f.originalname,
              size: f.size || f.buffer.length,
            });
          });
        });
      }
    }

    const userId = (req as any).user?.id || (req as any).userId;
    const ip = req.ip || req.socket.remoteAddress;
    const device = req.headers['user-agent'];
    const browser = req.headers['sec-ch-ua'] as string;

    const result = await this.service.chat(payload, attachedFiles, userId, ip, device, browser);

    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success(
        {
          conversationId: result.sessionId,
          question: result.question,
          answer: result.answer,
          referencedSources: result.referencedSources,
          provider: result.provider,
          model: result.model,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTime,
          metadata: result.metadata,
          downloadUrl: result.downloadUrl,
          signedDownloadToken: result.signedDownloadToken,
        },
        'Document chat processed successfully'
      )
    );
  });

  /**
   * HTTP Handler for SSE Chat Streaming: POST /api/v1/ai/chat/stream
   */
  public streamChat = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { question, sessionId, sources, options } = req.body || {};

    let parsedOptions: ChatOptions = {};
    if (options) {
      parsedOptions = typeof options === 'string' ? JSON.parse(options) : options;
    }

    const payload: ChatRequestPayload = {
      sessionId: sessionId || parsedOptions.sessionId,
      question: question || req.body?.prompt,
      sources: Array.isArray(sources) ? sources : typeof sources === 'string' ? JSON.parse(sources) : undefined,
      options: parsedOptions,
    };

    const attachedFiles: ChatInputFile[] = [];
    if (req.file) {
      attachedFiles.push({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size || req.file.buffer.length,
      });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const userId = (req as any).user?.id;
    const ip = req.ip;
    const device = req.headers['user-agent'];
    const browser = req.headers['sec-ch-ua'] as string;

    try {
      const result = await this.service.streamChat(
        payload,
        attachedFiles,
        (chunk: string) => {
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
        },
        userId,
        ip,
        device,
        browser
      );

      res.write(`data: ${JSON.stringify({ done: true, conversationId: result.sessionId, tokenUsage: result.tokenUsage })}\n\n`);
      res.end();
    } catch (error: any) {
      res.write(`data: ${JSON.stringify({ error: error.message || 'Stream error' })}\n\n`);
      res.end();
    }
  });

  /**
   * List Chat Sessions: GET /api/v1/ai/chat/sessions
   */
  public listSessions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user?.id || (req as any).userId;
    const sessions = await this.service.listSessions(userId);

    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success({ sessions }, 'Chat sessions retrieved successfully')
    );
  });

  /**
   * Get Chat Session History: GET /api/v1/ai/chat/sessions/:sessionId
   */
  public getSession = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { sessionId } = req.params;
    if (!sessionId) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Session ID is required');
    }

    const userId = (req as any).user?.id || (req as any).userId;
    const sessionData = await this.service.getSession(sessionId, userId);
    if (!sessionData) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Chat session not found');
    }

    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success(sessionData, 'Chat session retrieved successfully')
    );
  });

  /**
   * Delete Chat Session: DELETE /api/v1/ai/chat/sessions/:sessionId
   */
  public deleteSession = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { sessionId } = req.params;
    if (!sessionId) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Session ID is required');
    }

    const userId = (req as any).user?.id || (req as any).userId;
    const deleted = await this.service.deleteSession(sessionId, userId);
    if (!deleted) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Chat session not found or already deleted');
    }

    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success({ deleted: true, sessionId }, 'Chat session deleted successfully')
    );
  });
}

export const chatController = new ChatController();
