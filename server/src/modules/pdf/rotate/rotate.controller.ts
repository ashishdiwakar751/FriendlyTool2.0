/**
 * Rotate PDF Tool - Controller
 * Express HTTP controller for handling PDF rotation requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { rotateService, RotateService } from './rotate.service.js';
import { RotatePdfOptions } from './rotate.types.js';

export class RotateController {
  constructor(private readonly service: RotateService = rotateService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/rotate
   * Processes uploaded multipart/form-data file, rotation angle, target pages, and applyToAll flag
   */
  public rotatePdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Handle single file upload (via req.file or req.files array)
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const { rotation, pages, applyToAll, customFilename } = req.body || {};

    const options: RotatePdfOptions = {
      rotation,
      pages,
      applyToAll,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename,
    };

    const result = await this.service.rotatePdf(file, options);

    // Return standardized ApiResponse without exposing internal server paths
    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF pages successfully rotated.',
          result
        )
      );
  });
}

export const rotateController = new RotateController();
