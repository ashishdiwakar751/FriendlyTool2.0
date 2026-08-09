/**
 * PDF Redaction Tool - Controller
 * Express HTTP controller for handling PDF redaction requests.
 * Uses standard ApiResponse and NEVER exposes sensitive text or internal server paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { redactService, RedactService } from './redact.service.js';
import { RedactPdfOptions } from './redact.types.js';

export class RedactController {
  constructor(private readonly service: RedactService = redactService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/security/redact
   * Permanently redacts text, images, coordinates, pages, and metadata from uploaded PDF
   */
  public redactPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let pdfFile: Express.Multer.File | undefined;

    // Handle file uploaded via Multer field or req.files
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

    const {
      mode,
      type,
      coordinates,
      text,
      regex,
      preset,
      pages,
      removeMetadata,
      caseSensitive,
      wholeWord,
      redactionColor,
      customFilename,
    } = req.body || {};

    const options: RedactPdfOptions = {
      mode,
      type,
      coordinates,
      text,
      regex,
      preset,
      pages,
      removeMetadata: removeMetadata === true || removeMetadata === 'true',
      caseSensitive: caseSensitive === true || caseSensitive === 'true',
      wholeWord: wholeWord === true || wholeWord === 'true',
      redactionColor,
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.redactPdf(pdfFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF document successfully redacted permanently.',
          result
        )
      );
  });
}

export const redactController = new RedactController();
