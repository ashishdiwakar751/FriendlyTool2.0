/**
 * Unlock PDF Tool - Controller
 * Express HTTP controller for handling PDF unlock (password removal) requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { unlockService, UnlockService } from './unlock.service.js';
import { UnlockPdfOptions } from './unlock.types.js';

export class UnlockController {
  constructor(private readonly service: UnlockService = unlockService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/security/unlock
   * Removes password protection and decrypts uploaded PDF document
   */
  public unlockPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let pdfFile: Express.Multer.File | undefined;

    // Handle files uploaded via Multer fields or single file
    if (req.files) {
      if (Array.isArray(req.files)) {
        pdfFile = req.files[0];
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['file'] && filesMap['file'].length > 0) {
          pdfFile = filesMap['file'][0];
        } else if (filesMap['pdfFile'] && filesMap['pdfFile'].length > 0) {
          pdfFile = filesMap['pdfFile'][0];
        }
      }
    } else if (req.file) {
      pdfFile = req.file;
    }

    if (!pdfFile || !pdfFile.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded. Please attach a PDF file in form-data field "file".'
      );
    }

    const { password, customFilename } = req.body || {};

    const options: UnlockPdfOptions = {
      password: password || '',
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.unlockPdf(pdfFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF password protection removed successfully.',
          result
        )
      );
  });
}

export const unlockController = new UnlockController();
