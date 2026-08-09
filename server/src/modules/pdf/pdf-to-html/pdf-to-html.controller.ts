import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { pdfToHtmlService, PdfToHtmlService } from './pdf-to-html.service.js';
import { PdfToHtmlOptions } from './pdf-to-html.types.js';

export class PdfToHtmlController {
  constructor(private readonly service: PdfToHtmlService = pdfToHtmlService) {}

  public convertPdfToHtml = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const rawFile = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!rawFile || !rawFile.buffer) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No PDF file attached under key "file" or "files".');
    }

    const options: PdfToHtmlOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
    };

    const result = await this.service.convertPdfToHtml(rawFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, 'PDF converted to HTML successfully.', result));
  });
}

export const pdfToHtmlController = new PdfToHtmlController();
