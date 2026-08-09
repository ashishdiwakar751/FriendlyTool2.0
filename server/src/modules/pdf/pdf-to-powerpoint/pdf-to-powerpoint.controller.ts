/**
 * PDF to PowerPoint (PPTX) Converter Tool - Controller
 * Express HTTP controller for handling PDF to PowerPoint requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { pdfToPowerPointService, PdfToPowerPointService } from './pdf-to-powerpoint.service.js';
import { PdfToPowerPointOptions } from './pdf-to-powerpoint.types.js';

export class PdfToPowerPointController {
  constructor(private readonly service: PdfToPowerPointService = pdfToPowerPointService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/pdf-to-powerpoint
   * Processes uploaded multipart/form-data file and conversion options
   */
  public convertPdfToPowerPoint = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const { mode, pages, ranges, customFilename } = req.body || {};

    const options: PdfToPowerPointOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: customFilename || undefined,
      mode,
      pages,
      ranges,
    };

    const result = await this.service.convertPdfToPowerPoint(file, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF converted to PowerPoint presentation (.pptx) successfully.',
          result
        )
      );
  });
}

export const pdfToPowerPointController = new PdfToPowerPointController();
