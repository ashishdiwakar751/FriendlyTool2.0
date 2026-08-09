/**
 * Extract Pages PDF Tool - Controller
 * Express HTTP controller for handling PDF extract requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { extractService, ExtractService } from './extract.service.js';
import { ExtractPdfOptions } from './extract.types.js';

export class ExtractController {
  constructor(private readonly service: ExtractService = extractService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/extract
   * Processes uploaded multipart/form-data file and extract parameters
   */
  public extractPages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Handle single file upload (via req.file or req.files array)
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const { mode, pages, ranges, customFilename } = req.body || {};

    const options: ExtractPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: customFilename || undefined,
      mode,
      pages,
      ranges,
    };

    const result = await this.service.extractPages(file, options);

    // Return standardized ApiResponse without exposing internal server paths
    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF pages extracted successfully.',
          result
        )
      );
  });
}

export const extractController = new ExtractController();
