/**
 * Image OCR Tool - Controller
 * Express HTTP controller for handling Image OCR requests.
 * Returns standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { imageOcrService, ImageOcrService } from './image-ocr.service.js';
import { ImageOcrOptions } from './image-ocr.types.js';

export class ImageOcrController {
  constructor(private readonly service: ImageOcrService = imageOcrService) {}

  /**
   * HTTP Handler for POST /api/v1/image/ocr
   * Processes uploaded multipart/form-data image file(s) and OCR parameters
   */
  public processImageOcr = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Extract uploaded file or files array from Multer
    let fileList: Express.Multer.File[] = [];

    if (req.file) {
      fileList.push(req.file);
    } else if (Array.isArray(req.files)) {
      fileList = req.files as Express.Multer.File[];
    } else if (req.files && typeof req.files === 'object') {
      const filesObj = req.files as Record<string, Express.Multer.File[]>;
      Object.keys(filesObj).forEach((key) => {
        if (Array.isArray(filesObj[key])) {
          fileList.push(...filesObj[key]);
        }
      });
    }

    if (fileList.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image file was uploaded. Please attach image file(s) using form-data field "file" or "files".'
      );
    }

    const options: ImageOcrOptions = {
      engine: req.body?.engine,
      language: req.body?.language,
      exportFormat: req.body?.exportFormat,
      detectTables: req.body?.detectTables,
      detectHandwriting: req.body?.detectHandwriting,
      minConfidenceThreshold: req.body?.minConfidenceThreshold,
      preserveMetadata: req.body?.preserveMetadata,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.processImageOcr(fileList, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Image OCR processing completed successfully.',
        result
      )
    );
  });
}

export const imageOcrController = new ImageOcrController();
