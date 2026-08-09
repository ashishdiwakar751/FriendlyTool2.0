/**
 * Image Rotate Tool - Controller
 * Express HTTP controller for handling image rotation requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { rotateImageService, RotateImageService } from './rotate.service.js';
import { RotateImageOptions } from './rotate.types.js';

export class RotateImageController {
  constructor(private readonly service: RotateImageService = rotateImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/rotate
   * Processes uploaded multipart/form-data image file and rotation options
   */
  public rotateImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image file was uploaded. Please attach an image file using form-data field "file".'
      );
    }

    const options: RotateImageOptions = {
      angle: req.body?.angle,
      direction: req.body?.direction,
      autoOrient: req.body?.autoOrient,
      flipHorizontal: req.body?.flipHorizontal,
      flipVertical: req.body?.flipVertical,
      backgroundColor: req.body?.backgroundColor,
      preserveMetadata: req.body?.preserveMetadata,
      stripExif: req.body?.stripExif,
      targetFormat: req.body?.targetFormat,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.rotateImage(file, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Image file successfully rotated.',
        result
      )
    );
  });
}

export const rotateImageController = new RotateImageController();
