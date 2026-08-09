/**
 * Compress PDF Tool - Controller
 * Express HTTP controller for handling PDF compression requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { compressService, CompressService } from './compress.service.js';
import { CompressPdfOptions } from './compress.types.js';

export class CompressController {
  constructor(private readonly service: CompressService = compressService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/compress
   * Processes uploaded multipart/form-data file and compressionLevel parameter
   */
  public compressPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Handle single file upload (via req.file or req.files array)
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const compressionLevel = req.body?.compressionLevel;

    const options: CompressPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
      compressionLevel,
    };

    const result = await this.service.compressPdf(file, options);

    // Return standardized ApiResponse without exposing internal server paths
    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF file successfully compressed.',
          result
        )
      );
  });
}

export const compressController = new CompressController();
