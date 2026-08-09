import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { pdfToTextService, PdfToTextService } from './pdf-to-text.service.js';
import { PdfToTextOptions } from './pdf-to-text.types.js';

export class PdfToTextController {
  constructor(private readonly service: PdfToTextService = pdfToTextService) {}

  public extractText = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const rawFile = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);

    if (!rawFile || !rawFile.buffer) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No PDF file attached under key "file" or "files".');
    }

    const options: PdfToTextOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
    };

    const result = await this.service.extractText(rawFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, 'Text extracted from PDF successfully.', result));
  });
}

export const pdfToTextController = new PdfToTextController();
