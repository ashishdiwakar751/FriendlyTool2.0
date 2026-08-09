/**
 * Image OCR Module - Controller
 * Express HTTP controller for handling single and batch Image OCR requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { imageOcrService, ImageOcrService } from './image-ocr.service.js';
import { ImageOcrOptions } from './image-ocr.types.js';

export class ImageOcrController {
  constructor(private readonly service: ImageOcrService = imageOcrService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ocr/image
   * Extracts text from uploaded image files using OCR.
   */
  public processImageOcr = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let rawFiles: Express.Multer.File[] = [];

    // Collect files uploaded via Multer (array or fields or single file)
    if (req.files) {
      if (Array.isArray(req.files)) {
        rawFiles = req.files;
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        Object.keys(filesMap).forEach((key) => {
          if (Array.isArray(filesMap[key])) {
            rawFiles.push(...filesMap[key]);
          }
        });
      }
    } else if (req.file) {
      rawFiles = [req.file];
    }

    if (rawFiles.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No image files uploaded. Please attach image file(s) in form-data field "files[]" or "file".'
      );
    }

    const {
      language,
      engine,
      minConfidenceThreshold,
      exportTextFile,
      customFilename,
    } = req.body || {};

    const options: ImageOcrOptions = {
      engine: engine || 'TESSERACT',
      language: language || 'en',
      minConfidenceThreshold: minConfidenceThreshold ? Number(minConfidenceThreshold) : undefined,
      exportTextFile: exportTextFile === true || exportTextFile === 'true',
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.processImageOcr(rawFiles, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Image text extraction completed successfully using OCR.',
        {
          extractedText: result.fullText,
          confidenceScore: result.confidenceScore,
          imagesProcessed: result.imagesProcessed,
          language: result.languageUsed,
          engine: result.engineUsed,
          downloadUrl: result.downloadUrl,
          downloadToken: result.downloadToken,
          images: result.images,
        }
      )
    );
  });
}

export const imageOcrController = new ImageOcrController();
