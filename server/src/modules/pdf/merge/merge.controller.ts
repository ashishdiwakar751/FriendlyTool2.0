/**
 * Merge PDF Tool - Controller
 * Express HTTP controller for handling PDF merge requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { mergeService, MergeService } from './merge.service.js';
import { MergePdfOptions } from './merge.types.js';

export class MergeController {
  constructor(private readonly service: MergeService = mergeService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/merge
   * Processes uploaded multipart/form-data files[]
   */
  public mergePdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const files = req.files as Express.Multer.File[];

    if (!files || !Array.isArray(files) || files.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF files were uploaded. Please attach at least 2 PDF files using key "files[]".'
      );
    }

    const options: MergePdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
    };

    const result = await this.service.mergePdf(files, options);

    // Return standardized ApiResponse without internal paths
    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF files successfully merged.',
          result
        )
      );
  });
}

export const mergeController = new MergeController();
