/**
 * PDF to Image Converter Tool - Controller
 * Express HTTP controller for handling PDF to Image requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { pdfToImageService, PdfToImageService } from './pdf-to-image.service.js';
import { PdfToImageOptions } from './pdf-to-image.types.js';

export class PdfToImageController {
  constructor(private readonly service: PdfToImageService = pdfToImageService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/pdf-to-image
   * Processes uploaded multipart/form-data file and conversion parameters
   */
  public convertPdfToImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const { format, quality, dpi, mode, pages, ranges, customFilename } = req.body || {};

    const options: PdfToImageOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: customFilename || undefined,
      format,
      quality,
      dpi,
      mode,
      pages,
      ranges,
    };

    const result = await this.service.convertPdfToImage(file, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF pages converted to images successfully.',
          result
        )
      );
  });
}

export const pdfToImageController = new PdfToImageController();
