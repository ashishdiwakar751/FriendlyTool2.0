import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { pdfToZipService, PdfToZipService } from './pdf-to-zip.service.js';
import { PdfToZipOptions } from './pdf-to-zip.types.js';

export class PdfToZipController {
  constructor(private readonly service: PdfToZipService = pdfToZipService) {}

  public bundlePdfsToZip = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const rawFiles = req.files;

    let files: Express.Multer.File[] = [];
    if (Array.isArray(rawFiles)) {
      files = rawFiles;
    } else if (rawFiles && typeof rawFiles === 'object') {
      files = Object.values(rawFiles).flat();
    } else if (req.file) {
      files = [req.file];
    }

    if (!files || files.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No PDF files were uploaded for ZIP archiving.');
    }

    const options: PdfToZipOptions = {
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      customFilename: req.body?.customFilename || undefined,
    };

    const result = await this.service.bundlePdfsToZip(files, options);

    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, 'PDFs bundled into ZIP archive successfully.', result));
  });
}

export const pdfToZipController = new PdfToZipController();
