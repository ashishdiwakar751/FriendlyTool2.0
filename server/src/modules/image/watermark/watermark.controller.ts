/**
 * Image Watermark Tool - Controller
 * Express HTTP controller for handling image watermarking requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { watermarkImageService, WatermarkImageService } from './watermark.service.js';
import { WatermarkImageOptions, WatermarkInputFile } from './watermark.types.js';

export class WatermarkImageController {
  constructor(private readonly service: WatermarkImageService = watermarkImageService) {}

  /**
   * HTTP Handler for POST /api/v1/image/watermark
   * Processes uploaded multipart/form-data image file, optional watermark image, and watermark options
   */
  public applyWatermark = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let baseFile: Express.Multer.File | undefined;
    let watermarkFile: WatermarkInputFile | undefined;

    // Extract base image and optional watermark image from req.files or req.file
    if (req.files) {
      if (Array.isArray(req.files)) {
        if (req.files.length > 0) {
          baseFile = req.files[0];
        }
        if (req.files.length > 1) {
          const wm = req.files[1];
          watermarkFile = {
            originalname: wm.originalname,
            buffer: wm.buffer,
            mimetype: wm.mimetype,
            size: wm.size,
          };
        }
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['file'] && filesMap['file'].length > 0) {
          baseFile = filesMap['file'][0];
        } else if (filesMap['image'] && filesMap['image'].length > 0) {
          baseFile = filesMap['image'][0];
        } else if (filesMap['baseImage'] && filesMap['baseImage'].length > 0) {
          baseFile = filesMap['baseImage'][0];
        }

        if (filesMap['watermarkFile'] && filesMap['watermarkFile'].length > 0) {
          const wm = filesMap['watermarkFile'][0];
          watermarkFile = {
            originalname: wm.originalname,
            buffer: wm.buffer,
            mimetype: wm.mimetype,
            size: wm.size,
          };
        } else if (filesMap['watermarkImage'] && filesMap['watermarkImage'].length > 0) {
          const wm = filesMap['watermarkImage'][0];
          watermarkFile = {
            originalname: wm.originalname,
            buffer: wm.buffer,
            mimetype: wm.mimetype,
            size: wm.size,
          };
        } else if (filesMap['watermark'] && filesMap['watermark'].length > 0) {
          const wm = filesMap['watermark'][0];
          watermarkFile = {
            originalname: wm.originalname,
            buffer: wm.buffer,
            mimetype: wm.mimetype,
            size: wm.size,
          };
        }
      }
    } else if (req.file) {
      baseFile = req.file;
    }

    if (!baseFile || !baseFile.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image file uploaded. Please attach an image file using form-data field "file".'
      );
    }

    const {
      watermarkType,
      position,
      x,
      y,
      opacity,
      rotation,
      text,
      fontFamily,
      fontSize,
      bold,
      italic,
      underline,
      textColor,
      backgroundColor,
      scale,
      width,
      height,
      preserveMetadata,
      stripExif,
      targetFormat,
      customFilename,
    } = req.body || {};

    const options: WatermarkImageOptions = {
      watermarkType: watermarkType || 'text',
      position,
      x,
      y,
      opacity,
      rotation,
      textOptions: {
        text: text || '',
        fontFamily,
        fontSize,
        bold,
        italic,
        underline,
        textColor,
        backgroundColor,
        opacity,
        rotation,
      },
      imageOptions: {
        scale,
        width,
        height,
        opacity,
        rotation,
      },
      watermarkFile,
      preserveMetadata,
      stripExif,
      targetFormat,
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.applyWatermark(baseFile, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Watermark successfully applied to image file.',
        result
      )
    );
  });
}

export const watermarkImageController = new WatermarkImageController();
