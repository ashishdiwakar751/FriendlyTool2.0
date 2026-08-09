/**
 * Global Summarization Engine - Controller
 * Express HTTP Controller for POST /api/v1/ai/summarization
 * Standard ApiResponse format. NEVER exposes internal file paths or secrets.
 * Phase 8.5 — Summarization Engine
 */

import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { summarizationService, SummarizationService } from './summarization.service.js';
import { SummarizationInputFile, SummarizationOptions } from './summarization.types.js';

export class SummarizationController {
  constructor(private readonly service: SummarizationService = summarizationService) {}

  /**
   * HTTP Handler for POST /api/v1/ai/summarization
   * Accepts application/json and multipart/form-data.
   */
  public process = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const {
      text,
      summaryType,
      provider,
      model,
      fallbackProviders,
      source,
      customPrompt,
      targetLength,
      preserveFormatting,
      enableHierarchical,
      chunkSize,
      chunkOverlap,
      temperature,
      maxTokens,
      timeoutMs,
      maxRetries,
      outputFilename,
      exportFormat,
    } = req.body || {};

    // Collect attached files from Multer if present
    const attachedFiles: SummarizationInputFile[] = [];

    if (req.file) {
      attachedFiles.push({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size || req.file.buffer.length,
      });
    } else if (req.files) {
      if (Array.isArray(req.files)) {
        req.files.forEach((f) => {
          attachedFiles.push({
            buffer: f.buffer,
            mimetype: f.mimetype,
            originalname: f.originalname,
            size: f.size || f.buffer.length,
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
              size: f.size || f.buffer.length,
            });
          });
        });
      }
    }

    // Determine input source (file upload or direct text)
    const input: string | SummarizationInputFile | SummarizationInputFile[] =
      attachedFiles.length > 0 ? attachedFiles : text;

    if (!input || (typeof input === 'string' && input.trim().length === 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No content provided for summarization. Please upload a document or provide text to summarize.'
      );
    }

    // Parse fallbackProviders if passed as JSON string in form-data
    let parsedFallbackProviders = fallbackProviders;
    if (typeof fallbackProviders === 'string') {
      try {
        parsedFallbackProviders = JSON.parse(fallbackProviders);
      } catch {
        // keep string
      }
    }

    const options: SummarizationOptions = {
      summaryType,
      provider,
      model,
      fallbackProviders: parsedFallbackProviders,
      source,
      customPrompt,
      targetLength,
      preserveFormatting: preserveFormatting !== false && preserveFormatting !== 'false',
      enableHierarchical: enableHierarchical === true || enableHierarchical === 'true',
      chunkSize: chunkSize ? Number(chunkSize) : undefined,
      chunkOverlap: chunkOverlap ? Number(chunkOverlap) : undefined,
      temperature: temperature ? Number(temperature) : undefined,
      maxTokens: maxTokens ? Number(maxTokens) : undefined,
      timeoutMs: timeoutMs ? Number(timeoutMs) : undefined,
      maxRetries: maxRetries ? Number(maxRetries) : undefined,
      outputFilename,
      exportFormat,
    };

    // Extract request context metadata
    const user = (req as any).user;
    const contextInfo = {
      userId: user?.id || user?._id?.toString(),
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    // Execute Summarization
    const result = await this.service.summarize(input, options, contextInfo);

    // Return Standard ApiResponse
    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success(
        HTTP_STATUS.OK,
        'Summary generated successfully',
        {
          summary: result.summary,
          summaryType: result.summaryType,
          provider: result.provider,
          model: result.model,
          tokenUsage: result.tokenUsage,
          processingTimeMs: result.processingTimeMs,
          metadata: result.metadata,
          downloadUrl: result.downloadUrl,
          signedDownloadToken: result.signedDownloadToken,
        }
      )
    );
  });
}

export const summarizationController = new SummarizationController();
