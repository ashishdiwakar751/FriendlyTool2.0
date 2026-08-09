/**
 * Global AI Assistant - Controller
 * Express HTTP Controller for /api/v1/ai/assistant endpoints.
 * Standard ApiResponse format. NEVER exposes internal file paths or secrets.
 * Phase 8.7 — AI Assistant
 */

import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AssistantService } from './assistant.service.js';
import { AssistantInputFile, AssistantOptions, AssistantRequestPayload } from './assistant.types.js';

export class AssistantController {
  private service: AssistantService;

  constructor(service?: AssistantService) {
    this.service = service ?? new AssistantService();
  }

  /**
   * Main HTTP Handler for POST /api/v1/ai/assistant
   * Accepts application/json and multipart/form-data.
   */
  public assistant = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { prompt, sessionId, sources, options } = req.body || {};

    let parsedOptions: AssistantOptions = {};
    if (options) {
      parsedOptions = typeof options === 'string' ? JSON.parse(options) : options;
    }

    if (sessionId && !parsedOptions.sessionId) {
      parsedOptions.sessionId = sessionId;
    }

    const payload: AssistantRequestPayload = {
      sessionId: parsedOptions.sessionId,
      prompt: prompt || req.body?.question || req.body?.message,
      sources: Array.isArray(sources)
        ? sources
        : typeof sources === 'string'
        ? JSON.parse(sources)
        : undefined,
      options: parsedOptions,
    };

    const attachedFiles: AssistantInputFile[] = [];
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

    const result = await this.service.assistant(payload, attachedFiles, userId, ip, device, browser);

    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success(
        {
          conversationId: result.sessionId,
          detectedIntent: result.detectedIntent,
          assistantResponse: result.response,
          referencedServices: result.referencedServices,
          provider: result.provider,
          model: result.model,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTime,
          metadata: result.metadata,
          downloadUrl: result.downloadUrl,
          signedDownloadToken: result.signedDownloadToken,
        },
        'AI Assistant request processed successfully'
      )
    );
  });

  /**
   * SSE Streaming endpoint: POST /api/v1/ai/assistant/stream
   */
  public streamAssistant = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { prompt, sessionId, sources, options } = req.body || {};

    let parsedOptions: AssistantOptions = {};
    if (options) {
      parsedOptions = typeof options === 'string' ? JSON.parse(options) : options;
    }

    const payload: AssistantRequestPayload = {
      sessionId: parsedOptions.sessionId || sessionId,
      prompt: prompt || req.body?.question || req.body?.message,
      sources: Array.isArray(sources)
        ? sources
        : typeof sources === 'string'
        ? JSON.parse(sources)
        : undefined,
      options: parsedOptions,
    };

    const attachedFiles: AssistantInputFile[] = [];
    if (req.file) {
      attachedFiles.push({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size || req.file.buffer.length,
      });
    }

    const userId = (req as any).user?.id || (req as any).userId;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const result = await this.service.streamAssistant(payload, attachedFiles, userId, (chunk: string) => {
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      });

      res.write(
        `data: ${JSON.stringify({
          done: true,
          conversationId: result.sessionId,
          detectedIntent: result.detectedIntent,
          provider: result.provider,
          model: result.model,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTime,
        })}\n\n`
      );
      res.end();
    } catch (error: any) {
      res.write(`data: ${JSON.stringify({ error: error.message || 'Streaming failed' })}\n\n`);
      res.end();
    }
  });

  /**
   * List sessions: GET /api/v1/ai/assistant/sessions
   */
  public listSessions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user?.id || (req as any).userId;
    const sessions = await this.service.listUserSessions(userId);

    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success({ sessions }, 'Assistant sessions retrieved successfully')
    );
  });

  /**
   * Get single session: GET /api/v1/ai/assistant/sessions/:sessionId
   */
  public getSession = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { sessionId } = req.params;
    if (!sessionId) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Session ID is required');
    }

    const data = await this.service.getSessionHistory(sessionId);
    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success(data, 'Assistant session retrieved successfully')
    );
  });

  /**
   * Delete session: DELETE /api/v1/ai/assistant/sessions/:sessionId
   */
  public deleteSession = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { sessionId } = req.params;
    if (!sessionId) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Session ID is required');
    }

    await this.service.deleteUserSession(sessionId);
    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success({ sessionId }, 'Assistant session deleted successfully')
    );
  });

  /**
   * Export conversation: POST /api/v1/ai/assistant/export
   */
  public exportConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { sessionId, format } = req.body || {};
    if (!sessionId) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Session ID is required for export');
    }

    const exportData = await this.service.exportConversation(sessionId, format);
    res.setHeader('Content-Type', exportData.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${exportData.filename}"`);
    res.send(exportData.content);
  });
}

export const assistantController = new AssistantController();
