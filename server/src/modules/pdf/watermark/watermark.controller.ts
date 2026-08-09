/**
 * Watermark PDF Tool - Controller
 * Express HTTP controller for handling PDF watermark requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { watermarkService, WatermarkService } from './watermark.service.js'; // Note relative ESM import
import { WatermarkPdfOptions, InputImageFile } from './watermark.types.js';

export class WatermarkController {
  constructor(private readonly service: WatermarkService = watermarkService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/watermark
   * Processes uploaded multipart/form-data PDF, watermark options, and optional watermark image file
   */
  public applyWatermark = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let pdfFile: Express.Multer.File | undefined;
    let imageFile: InputImageFile | undefined;

    // Handle files uploaded via multer fields or single upload
    if (req.files) {
      if (Array.isArray(req.files)) {
        pdfFile = req.files[0];
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['pdfFile'] && filesMap['pdfFile'].length > 0) {
          pdfFile = filesMap['pdfFile'][0];
        } else if (filesMap['file'] && filesMap['file'].length > 0) {
          pdfFile = filesMap['file'][0];
        }

        if (filesMap['image'] && filesMap['image'].length > 0) {
          const img = filesMap['image'][0];
          imageFile = {
            originalname: img.originalname,
            buffer: img.buffer,
            mimetype: img.mimetype,
            size: img.size,
          };
        } else if (filesMap['imageFile'] && filesMap['imageFile'].length > 0) {
          const img = filesMap['imageFile'][0];
          imageFile = {
            originalname: img.originalname,
            buffer: img.buffer,
            mimetype: img.mimetype,
            size: img.size,
          };
        }
      }
    } else if (req.file) {
      pdfFile = req.file;
    }

    if (!pdfFile || !pdfFile.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded. Please attach a PDF file in form-data field "pdfFile".'
      );
    }

    const {
      watermarkType,
      text,
      fontSize,
      fontColor,
      opacity,
      rotation,
      position,
      pages,
      applyToAll,
      placement,
      bold,
      italic,
      underline,
      alignment,
      scale,
      width,
      height,
      x,
      y,
      customFilename,
    } = req.body || {};

    const options: WatermarkPdfOptions = {
      watermarkType: watermarkType || 'text',
      textOptions: {
        text: text || '',
        fontSize,
        fontColor,
        opacity,
        rotation,
        bold,
        italic,
        underline,
        alignment,
        x,
        y,
        position,
      },
      imageOptions: {
        scale,
        width,
        height,
        opacity,
        rotation,
        x,
        y,
        position,
      },
      imageFile,
      placement,
      pages,
      applyToAll,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
      customFilename,
    };

    const result = await this.service.applyWatermark(pdfFile, options);

    // Return standardized ApiResponse without exposing internal server paths
    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Watermark successfully applied to PDF document.',
          result
        )
      );
  });
}

export const watermarkController = new WatermarkController();
