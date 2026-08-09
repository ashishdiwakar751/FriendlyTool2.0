/**
 * Image AI Upscale Tool - Controller
 * Express HTTP controller for handling AI image upscale requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { upscaleImageService, UpscaleImageService } from './upscale.service.js';
import { UpscaleImageOptions } from './upscale.types.js';

export class UpscaleImageController {
  constructor(private readonly service: UpscaleImageService = upscaleImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/upscale
   * Processes uploaded multipart/form-data image file(s) and AI upscaling parameters
   */
  public upscaleImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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

    const options: UpscaleImageOptions = {
      scaleFactor: req.body?.scaleFactor,
      customScale: req.body?.customScale,
      targetWidth: req.body?.targetWidth,
      targetHeight: req.body?.targetHeight,
      mode: req.body?.mode,
      provider: req.body?.provider,
      qualityEnhancement: req.body?.qualityEnhancement,
      edgeEnhancement: req.body?.edgeEnhancement,
      noiseReduction: req.body?.noiseReduction,
      sharpening: req.body?.sharpening,
      faceEnhancement: req.body?.faceEnhancement,
      preserveMetadata: req.body?.preserveMetadata,
      stripExif: req.body?.stripExif,
      targetFormat: req.body?.targetFormat,
      customFilename: req.body?.customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    if (fileList.length === 1) {
      const result = await this.service.upscaleImage(fileList[0], options);
      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Image file successfully upscaled with AI enhancement.',
          result
        )
      );
    } else {
      const batchResult = await this.service.upscaleBatch(fileList, options);
      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Batch image files successfully upscaled with AI enhancement.',
          batchResult
        )
      );
    }
  });
}

export const upscaleImageController = new UpscaleImageController();
