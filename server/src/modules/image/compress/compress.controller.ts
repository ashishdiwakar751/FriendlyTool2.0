/**
 * Image Compression Tool - Controller
 * Express HTTP controller for handling image compression requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { compressImageService, CompressImageService } from './compress.service.js';
import { CompressImageOptions } from './compress.types.js';

export class CompressImageController {
  constructor(private readonly service: CompressImageService = compressImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/compress
   * Processes uploaded multipart/form-data image file and compression options
   */
  public compressImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image file was uploaded. Please attach an image file using form-data field "file".'
      );
    }

    const options: CompressImageOptions = {
      mode: req.body?.mode,
      quality: req.body?.quality,
      preserveMetadata: req.body?.preserveMetadata,
      stripExif: req.body?.stripExif,
      targetFormat: req.body?.targetFormat,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.compressImage(file, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Image file successfully compressed.',
        result
      )
    );
  });
}

export const compressImageController = new CompressImageController();
