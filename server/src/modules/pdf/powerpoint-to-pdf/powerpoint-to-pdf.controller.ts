/**
 * PowerPoint (PPTX) to PDF Converter Tool - Controller
 * Express HTTP controller for handling PowerPoint to PDF conversion requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { powerpointToPdfService, PowerPointToPdfService } from './powerpoint-to-pdf.service.js';
import { PowerPointToPdfOptions } from './powerpoint-to-pdf.types.js';

export class PowerPointToPdfController {
  constructor(private readonly service: PowerPointToPdfService = powerpointToPdfService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/powerpoint-to-pdf
   * Processes uploaded multipart/form-data file and conversion options
   */
  public convertPowerPointToPdf = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

      if (!file || !file.buffer) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'No PowerPoint presentation file was uploaded. Please attach a PPTX file using form-data field "file".'
        );
      }

      const { customFilename, pageSize, orientation, preserveFormatting } = req.body || {};

      const options: PowerPointToPdfOptions = {
        userId: req.user?.id,
        ipAddress: req.ip || req.socket?.remoteAddress,
        device: (req.headers['user-agent'] as string) || undefined,
        browser: (req.headers['user-agent'] as string) || undefined,
        customFilename: customFilename || undefined,
        pageSize,
        orientation,
        preserveFormatting: preserveFormatting !== undefined ? Boolean(preserveFormatting) : true,
      };

      const result = await this.service.convertPowerPointToPdf(file, options);

      res
        .status(HTTP_STATUS.OK)
        .json(
          new ApiResponse(
            HTTP_STATUS.OK,
            'PowerPoint presentation converted to PDF successfully.',
            result
          )
        );
    }
  );
}

export const powerpointToPdfController = new PowerPointToPdfController();
