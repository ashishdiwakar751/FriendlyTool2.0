/**
 * Split PDF Tool - Controller
 * Express HTTP controller for handling PDF split requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { splitService, SplitService } from './split.service.js';
import { SplitPdfOptions, SplitMode } from './split.types.js';

export class SplitController {
  constructor(private readonly service: SplitService = splitService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/split
   * Processes uploaded multipart/form-data file and split parameters
   */
  public splitPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Handle single file upload (via req.file or req.files array)
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const mode: SplitMode = (req.body?.mode as SplitMode) || 'every-page';
    const ranges = req.body?.ranges;
    const pages = req.body?.pages;

    const options: SplitPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
      mode,
      ranges,
      pages,
    };

    const result = await this.service.splitPdf(file, options);

    // Return standardized ApiResponse without exposing internal server paths
    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF file successfully split into separate documents.',
          result
        )
      );
  });
}

export const splitController = new SplitController();
