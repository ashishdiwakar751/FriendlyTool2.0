/**
 * Word (DOCX) to PDF Converter Tool - Controller
 * Express HTTP controller for handling Word to PDF conversion requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { wordToPdfService, WordToPdfService } from './word-to-pdf.service.js';
import { WordToPdfOptions } from './word-to-pdf.types.js';

export class WordToPdfController {
  constructor(private readonly service: WordToPdfService = wordToPdfService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/word-to-pdf
   * Processes uploaded multipart/form-data file and conversion options
   */
  public convertWordToPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No Word document file was uploaded. Please attach a DOCX file using form-data field "file".'
      );
    }

    const { customFilename, pageSize, orientation, margin, preserveFormatting } = req.body || {};

    const options: WordToPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: customFilename || undefined,
      pageSize,
      orientation,
      margin,
      preserveFormatting: preserveFormatting !== undefined ? Boolean(preserveFormatting) : true,
    };

    const result = await this.service.convertWordToPdf(file, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Word document converted to PDF successfully.',
          result
        )
      );
  });
}

export const wordToPdfController = new WordToPdfController();
