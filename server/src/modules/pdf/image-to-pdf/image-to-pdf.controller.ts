/**
 * Image to PDF Converter Tool - Controller
 * Express HTTP controller for handling Image to PDF conversion requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { imageToPdfService, ImageToPdfService } from './image-to-pdf.service.js';
import { ImageToPdfOptions } from './image-to-pdf.types.js';

export class ImageToPdfController {
  constructor(private readonly service: ImageToPdfService = imageToPdfService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/image-to-pdf
   * Processes uploaded multipart/form-data image files and options
   */
  public convertImagesToPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const rawFiles = req.files;

    let files: Express.Multer.File[] = [];
    if (Array.isArray(rawFiles)) {
      files = rawFiles;
    } else if (rawFiles && typeof rawFiles === 'object') {
      files = Object.values(rawFiles).flat();
    } else if (req.file) {
      files = [req.file];
    }

    if (!files || files.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image files were uploaded. Please attach image files using form-data field "files[]".'
      );
    }

    const { pageSize, orientation, margin, fit, customFilename } = req.body || {};

    const options: ImageToPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: customFilename || undefined,
      pageSize,
      orientation,
      margin,
      fit,
    };

    const result = await this.service.convertImagesToPdf(files, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Images converted to PDF successfully.',
          result
        )
      );
  });
}

export const imageToPdfController = new ImageToPdfController();
