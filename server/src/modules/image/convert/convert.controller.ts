/**
 * Image Convert Tool - Controller
 * Express HTTP controller for handling image conversion requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { convertImageService, ConvertImageService } from './convert.service.js';
import { ConvertImageInputFile, ConvertImageOptions } from './convert.types.js';

export class ConvertImageController {
  constructor(private readonly service: ConvertImageService = convertImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/convert
   * Processes uploaded multipart/form-data image file(s) and conversion parameters
   */
  public convertImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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

    const options: ConvertImageOptions = {
      targetFormat: req.body?.targetFormat,
      quality: req.body?.quality,
      lossless: req.body?.lossless,
      colorSpace: req.body?.colorSpace,
      preserveMetadata: req.body?.preserveMetadata,
      stripExif: req.body?.stripExif,
      transparencyHandling: req.body?.transparencyHandling,
      backgroundColor: req.body?.backgroundColor,
      preserveAnimated: req.body?.preserveAnimated,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    if (fileList.length === 1) {
      const result = await this.service.convertImage(fileList[0], options);
      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Image file successfully converted.',
          result
        )
      );
    } else {
      const batchResult = await this.service.convertBatch(fileList, options);
      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Batch image files successfully converted.',
          batchResult
        )
      );
    }
  });
}

export const convertImageController = new ConvertImageController();
