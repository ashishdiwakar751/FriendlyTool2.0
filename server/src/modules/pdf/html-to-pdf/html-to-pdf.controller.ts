import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { htmlToPdfService, HtmlToPdfService } from './html-to-pdf.service.js';
import { HtmlToPdfOptions } from './html-to-pdf.types.js';

export class HtmlToPdfController {
  constructor(private readonly service: HtmlToPdfService = htmlToPdfService) {}

  public convertHtmlToPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const rawFile = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);
    const htmlContent = req.body?.htmlContent || req.body?.html;

    if (!rawFile && !htmlContent) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Please attach an HTML file or provide "htmlContent".');
    }

    const options: HtmlToPdfOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
      htmlContent,
    };

    const result = await this.service.convertHtmlToPdf(rawFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, 'HTML converted to PDF successfully.', result));
  });
}

export const htmlToPdfController = new HtmlToPdfController();
