/**
 * AI PDF Chat Module - Controller
 * Express HTTP controller for handling AI PDF conversational interface requests.
 * Standard ApiResponse format. NEVER exposes internal server file paths, API keys, or raw secrets.
 * Phase 6.18.4 - AI Chat with PDF
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { chatService, ChatService } from './chat.service.js';
import { ChatInputFile, ChatOptions } from './chat.types.js';

export class ChatController {
  constructor(private readonly service: ChatService = chatService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ai/chat
   * Accepts multipart/form-data with optional PDF file and AI chat parameters.
   */
  public processChat = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let fileUpload: Express.Multer.File | undefined;

    // Retrieve file from Multer request (req.file or single item in req.files)
    if (req.file) {
      fileUpload = req.file;
    } else if (req.files) {
      if (Array.isArray(req.files) && req.files.length > 0) {
        fileUpload = req.files[0];
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['file'] && filesMap['file'].length > 0) {
          fileUpload = filesMap['file'][0];
        } else {
          const firstKey = Object.keys(filesMap)[0];
          if (firstKey && filesMap[firstKey].length > 0) {
            fileUpload = filesMap[firstKey][0];
          }
        }
      }
    }

    const {
      provider,
      model,
      question,
      conversationId,
      systemPrompt,
      customFilename,
    } = req.body || {};

    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Reject: Missing question. Field "question" is required in form-data body.'
      );
    }

    if (!fileUpload && !conversationId) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Either attach a PDF file in form-data field "file" or provide an existing "conversationId".'
      );
    }

    const options: ChatOptions = {
      provider: provider || 'openai',
      model: model || undefined,
      question: question.trim(),
      conversationId: conversationId || undefined,
      systemPrompt: systemPrompt || undefined,
      customFilename: customFilename || undefined,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    let serviceInput: ChatInputFile | undefined;
    if (fileUpload) {
      serviceInput = {
        originalname: fileUpload.originalname,
        buffer: fileUpload.buffer,
        mimetype: fileUpload.mimetype,
        size: fileUpload.size || fileUpload.buffer.length,
      };
    }

    const result = await this.service.chatWithPdf(serviceInput, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'AI PDF Chat response generated successfully.',
        {
          answer: result.answer,
          conversationId: result.conversationId,
          referencedPages: result.referencedPages,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTimeMs,
          provider: result.provider,
          model: result.model,
          historyCount: result.historyCount,
          jobId: result.jobId,
          fileId: result.fileId,
          downloadToken: result.downloadToken,
        }
      )
    );
  });
}

export const chatController = new ChatController();
