/**
 * AI PDF Explain Module - Controller
 * Express HTTP controller for handling AI PDF concept explanation requests.
 * Standard ApiResponse format. NEVER exposes internal server file paths, API keys, or raw secrets.
 * Phase 6.18.5 - AI Explain PDF
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { explainService, ExplainService } from './explain.service.js';
import { ExplainInputFile, ExplainOptions, ExplanationStyle } from './explain.types.js';

export class ExplainController {
  constructor(private readonly service: ExplainService = explainService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ai/explain
   * Accepts multipart/form-data with PDF file and AI explanation parameters.
   */
  public processExplain = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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
      style,
      pages,
      ranges,
      selectedText,
      prompt,
      content,
      text,
      customFilename,
    } = req.body || {};

    const rawContent = content || prompt || text || selectedText;

    if (!fileUpload && (!rawContent || typeof rawContent !== 'string' || rawContent.trim().length === 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded or text content provided for explanation.'
      );
    }

    const options: ExplainOptions = {
      provider: provider || 'gemini',
      model: model || undefined,
      style: (style as ExplanationStyle) || 'simple',
      pages: pages || undefined,
      ranges: ranges || undefined,
      selectedText: selectedText || rawContent || undefined,
      prompt: prompt || rawContent || undefined,
      customFilename: customFilename || undefined,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    let serviceInput: ExplainInputFile | undefined;
    if (fileUpload) {
      serviceInput = {
        originalname: fileUpload.originalname,
        buffer: fileUpload.buffer,
        mimetype: fileUpload.mimetype,
        size: fileUpload.size || fileUpload.buffer.length,
      };
    }

    const result = await this.service.explainPdf(serviceInput, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'PDF concepts explained successfully.',
        {
          explanation: result.explanation,
          referencedPages: result.referencedPages,
          style: result.style,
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

export const explainController = new ExplainController();
