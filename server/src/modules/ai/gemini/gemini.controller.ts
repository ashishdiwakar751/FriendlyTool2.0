/**
 * Google Gemini AI Integration Module - Controller
 * Express HTTP Controller for POST /api/v1/ai/gemini
 * Standard ApiResponse format. NEVER exposes API keys, internal config, or secrets.
 * Phase 8.2 - Gemini Integration
 */

import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { geminiService, GeminiService } from './gemini.service.js';
import { GeminiExecutionOptions, GeminiInputFile } from './gemini.types.js';

export class GeminiController {
  constructor(private readonly service: GeminiService = geminiService) {}

  /**
   * HTTP Handler for POST /api/v1/ai/gemini
   * Accepts both application/json and multipart/form-data.
   */
  public execute = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const {
      prompt,
      model,
      systemInstruction,
      temperature,
      topP,
      topK,
      maxOutputTokens,
      stream,
      responseFormat,
      tools,
      conversationId,
      timeoutMs,
      maxRetries,
    } = req.body || {};

    // Retrieve file attachments from Multer if present (for multimodal image/file inputs)
    const attachedFiles: GeminiInputFile[] = [];
    if (req.file) {
      attachedFiles.push({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size,
      });
    } else if (req.files) {
      if (Array.isArray(req.files)) {
        req.files.forEach((f) => {
          attachedFiles.push({
            buffer: f.buffer,
            mimetype: f.mimetype,
            originalname: f.originalname,
            size: f.size,
          });
        });
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        Object.values(filesMap).forEach((fileArr) => {
          fileArr.forEach((f) => {
            attachedFiles.push({
              buffer: f.buffer,
              mimetype: f.mimetype,
              originalname: f.originalname,
              size: f.size,
            });
          });
        });
      }
    }

    // Parse prompt if provided as JSON string in multipart body
    let parsedPrompt = prompt;
    if (typeof prompt === 'string' && (prompt.startsWith('{') || prompt.startsWith('['))) {
      try {
        parsedPrompt = JSON.parse(prompt);
      } catch {
        // Keep as string if parsing fails
      }
    }

    // Parse tools if provided as JSON string
    let parsedTools = tools;
    if (typeof tools === 'string') {
      try {
        parsedTools = JSON.parse(tools);
      } catch {
        // Keep original
      }
    }

    const options: GeminiExecutionOptions = {
      provider: 'gemini',
      model: model || undefined,
      prompt: parsedPrompt,
      systemInstruction: systemInstruction || undefined,
      temperature: temperature !== undefined ? Number(temperature) : undefined,
      topP: topP !== undefined ? Number(topP) : undefined,
      topK: topK !== undefined ? Number(topK) : undefined,
      maxOutputTokens: maxOutputTokens !== undefined ? Number(maxOutputTokens) : undefined,
      stream: stream === true || stream === 'true',
      responseFormat: responseFormat === 'json' ? 'json' : 'text',
      tools: Array.isArray(parsedTools) ? parsedTools : undefined,
      conversationId: conversationId || undefined,
      timeoutMs: timeoutMs !== undefined ? Number(timeoutMs) : undefined,
      maxRetries: maxRetries !== undefined ? Number(maxRetries) : undefined,
      files: attachedFiles.length > 0 ? attachedFiles : undefined,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    // Handle Streaming Response if requested
    if (options.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      for await (const chunk of this.service.stream(options)) {
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      }
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }

    // Handle Standard Execution Response
    const result = await this.service.execute(options);

    // Sanitize response to NEVER expose API keys, internal config, or secrets
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Google Gemini request executed successfully.',
        {
          provider: result.provider,
          model: result.model,
          response: {
            text: result.text,
            json: result.json,
            toolCalls: result.toolCalls,
            finishReason: result.finishReason,
          },
          usage: result.usage,
          tokenCount: result.tokenCount,
          processingTime: result.durationMs,
          conversationId: result.conversationId,
        }
      )
    );
  });
}

export const geminiController = new GeminiController();
