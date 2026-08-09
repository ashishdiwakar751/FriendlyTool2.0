/**
 * Image Resize Tool - Controller
 * Express HTTP controller for handling image resizing requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { resizeImageService, ResizeImageService } from './resize.service.js';
import { ResizeImageOptions } from './resize.types.js';

export class ResizeImageController {
  constructor(private readonly service: ResizeImageService = resizeImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/resize
   * Processes uploaded multipart/form-data image file and resize options
   */
  public resizeImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image file was uploaded. Please attach an image file using form-data field "file".'
      );
    }

    const options: ResizeImageOptions = {
      mode: req.body?.mode,
      width: req.body?.width,
      height: req.body?.height,
      percentage: req.body?.percentage,
      preserveAspectRatio: req.body?.preserveAspectRatio,
      maintainAspectRatio: req.body?.maintainAspectRatio,
      interpolation: req.body?.interpolation,
      fit: req.body?.fit,
      position: req.body?.position,
      background: req.body?.background,
      preserveMetadata: req.body?.preserveMetadata,
      stripExif: req.body?.stripExif,
      targetFormat: req.body?.targetFormat,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.resizeImage(file, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Image file successfully resized.',
        result
      )
    );
  });
}

export const resizeImageController = new ResizeImageController();
