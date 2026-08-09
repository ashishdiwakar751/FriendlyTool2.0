/**
 * AI PDF Summarizer Module - Controller
 * Express HTTP controller for handling AI PDF summarization requests.
 * Standard ApiResponse format. NEVER exposes internal server file paths, API keys, or raw secrets.
 * Phase 6.18.2 - AI PDF Summarizer
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { summarizeService, SummarizeService } from './summarize.service.js';
import { SummarizeInputFile, SummarizeOptions, SummaryType } from './summarize.types.js';

export class SummarizeController {
  constructor(private readonly service: SummarizeService = summarizeService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ai/summarize
   * Accepts multipart/form-data with PDF file and AI summarization options.
   */
  public processSummarize = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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
      summaryType,
      language,
      customPrompt,
      content,
      prompt,
      text,
      customFilename,
    } = req.body || {};

    const rawContent = content || prompt || text;

    if (!fileUpload && (!rawContent || typeof rawContent !== 'string' || rawContent.trim().length === 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded or text content provided for summarization.'
      );
    }

    const options: SummarizeOptions = {
      provider: provider || 'gemini',
      model: model || undefined,
      summaryType: (summaryType as SummaryType) || 'medium',
      language: language || 'English',
      customPrompt: customPrompt || undefined,
      content: rawContent || undefined,
      customFilename: customFilename || undefined,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    let serviceInput: SummarizeInputFile | undefined;
    if (fileUpload) {
      serviceInput = {
        originalname: fileUpload.originalname,
        buffer: fileUpload.buffer,
        mimetype: fileUpload.mimetype,
        size: fileUpload.size || fileUpload.buffer.length,
      };
    }

    const result = await this.service.summarizePdf(serviceInput, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'PDF summarized successfully.',
        {
          summary: result.summary,
          summaryType: result.summaryType,
          language: result.language,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTimeMs,
          provider: result.provider,
          model: result.model,
          downloadUrl: result.downloadUrl,
          downloadUrls: result.downloadUrls,
          signedDownloadToken: result.downloadToken,
          jobId: result.jobId,
          fileId: result.fileId,
        }
      )
    );
  });
}

export const summarizeController = new SummarizeController();
