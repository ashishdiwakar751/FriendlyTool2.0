/**
 * Delete Pages PDF Tool - Controller
 * Express HTTP controller for handling PDF page deletion requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { deleteService, DeleteService } from './delete.service.js';
import { DeletePdfOptions } from './delete.types.js';

export class DeleteController {
  constructor(private readonly service: DeleteService = deleteService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/delete-pages
   * Processes uploaded multipart/form-data file and page deletion parameters
   */
  public deletePages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!file || !file.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file was uploaded. Please attach a PDF file using form-data field "file".'
      );
    }

    const { mode, pages, ranges, customFilename } = req.body || {};

    const options: DeletePdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename: customFilename || undefined,
      mode,
      pages,
      ranges,
    };

    const result = await this.service.deletePages(file, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF pages deleted successfully.',
          result
        )
      );
  });
}

export const deleteController = new DeleteController();
