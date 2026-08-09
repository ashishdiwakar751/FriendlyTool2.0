/**
 * Global Translation Engine - Controller
 * Express HTTP Controller for POST /api/v1/ai/translation
 * Standard ApiResponse format. NEVER exposes internal file paths or secrets.
 * Phase 8.4 — Translation Engine
 */

import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { translationService, TranslationService } from './translation.service.js';
import { TranslationInputFile, TranslationOptions } from './translation.types.js';

export class TranslationController {
  constructor(private readonly service: TranslationService = translationService) {}

  /**
   * HTTP Handler for POST /api/v1/ai/translation
   * Accepts both application/json and multipart/form-data.
   */
  public process = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const {
      text,
      sourceLanguage,
      targetLanguage,
      provider,
      model,
      fallbackProviders,
      source,
      glossary,
      preserveTerminology,
      preserveFormatting,
      chunkSize,
      chunkOverlap,
      contextWindow,
      temperature,
      maxTokens,
      timeoutMs,
      maxRetries,
      outputFilename,
      exportFormat,
    } = req.body || {};

    // Collect attached files from Multer if present
    const attachedFiles: TranslationInputFile[] = [];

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
    const input: string | TranslationInputFile | TranslationInputFile[] =
      attachedFiles.length > 0 ? attachedFiles : text;

    if (!input || (typeof input === 'string' && input.trim().length === 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No translation content provided. Please upload a document or provide text to translate.'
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

    // Parse glossary if passed as JSON string in form-data
    let parsedGlossary = glossary;
    if (typeof glossary === 'string') {
      try {
        parsedGlossary = JSON.parse(glossary);
      } catch {
        // keep string
      }
    }

    const options: TranslationOptions = {
      sourceLanguage,
      targetLanguage,
      provider,
      model,
      fallbackProviders: parsedFallbackProviders,
      source,
      glossary: parsedGlossary,
      preserveTerminology: preserveTerminology === true || preserveTerminology === 'true',
      preserveFormatting: preserveFormatting !== false && preserveFormatting !== 'false',
      chunkSize: chunkSize ? Number(chunkSize) : undefined,
      chunkOverlap: chunkOverlap ? Number(chunkOverlap) : undefined,
      contextWindow,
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

    // Execute translation
    const result = await this.service.translate(input, options, contextInfo);

    // Return standardized API Response
    res.status(HTTP_STATUS.OK).json(
      ApiResponse.success(
        HTTP_STATUS.OK,
        'Translation completed successfully',
        {
          sourceLanguage: result.sourceLanguage,
          targetLanguage: result.targetLanguage,
          translatedContent: result.translatedContent,
          tokenUsage: result.tokenUsage,
          processingTimeMs: result.processingTimeMs,
          provider: result.provider,
          model: result.model,
          metadata: result.metadata,
          downloadUrl: result.downloadUrl,
          signedDownloadToken: result.signedDownloadToken,
        }
      )
    );
  });
}

export const translationController = new TranslationController();
