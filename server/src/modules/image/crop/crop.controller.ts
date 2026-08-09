/**
 * Image Crop Tool - Controller
 * Express HTTP controller for handling image cropping requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { cropImageService, CropImageService } from './crop.service.js';
import { CropImageOptions } from './crop.types.js';

export class CropImageController {
  constructor(private readonly service: CropImageService = cropImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/crop
   * Processes uploaded multipart/form-data image file and crop options
   */
  public cropImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image file was uploaded. Please attach an image file using form-data field "file".'
      );
    }

    const options: CropImageOptions = {
      mode: req.body?.mode,
      x: req.body?.x,
      y: req.body?.y,
      width: req.body?.width,
      height: req.body?.height,
      aspectRatio: req.body?.aspectRatio,
      preserveMetadata: req.body?.preserveMetadata,
      stripExif: req.body?.stripExif,
      circularMask: req.body?.circularMask,
      targetFormat: req.body?.targetFormat,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.cropImage(file, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Image file successfully cropped.',
        result
      )
    );
  });
}

export const cropImageController = new CropImageController();
