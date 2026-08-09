import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { textToPdfService, TextToPdfService } from './text-to-pdf.service.js';
import { TextToPdfOptions } from './text-to-pdf.types.js';

export class TextToPdfController {
  constructor(private readonly service: TextToPdfService = textToPdfService) {}

  public convertTextToPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const rawFile = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);
    const textContent = req.body?.textContent || req.body?.text;

    if (!rawFile && !textContent) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Please provide text file attachment or "textContent" form field.');
    }

    const options: TextToPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
      textContent,
    };

    const result = await this.service.convertTextToPdf(rawFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, 'Text converted to PDF successfully.', result));
  });
}

export const textToPdfController = new TextToPdfController();
