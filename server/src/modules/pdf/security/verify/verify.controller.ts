/**
 * PDF Digital Signature Verification Tool - Controller
 * Express HTTP controller for handling PDF digital signature verification requests.
 * Uses standard ApiResponse and NEVER exposes private keys, certificate secrets,
 * or internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { verifyService, VerifyService } from './verify.service.js';
import { VerifyPdfOptions } from './verify.types.js';

export class VerifyController {
  constructor(private readonly service: VerifyService = verifyService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/security/verify
   * Verifies digital signatures and certificate validity in uploaded PDF document
   */
  public verifyPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let pdfFile: Express.Multer.File | undefined;

    // Handle files uploaded via Multer field or req.files
    if (req.files) {
      if (Array.isArray(req.files)) {
        pdfFile = req.files.find(
          (f) => f.fieldname === 'file' || f.fieldname === 'pdfFile' || f.mimetype === 'application/pdf'
        );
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

    const options: VerifyPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.verifyPdf(pdfFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF digital signature verification completed successfully.',
          result
        )
      );
  });
}

export const verifyController = new VerifyController();
