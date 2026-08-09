/**
 * Image Background Remove Tool - Controller
 * Express HTTP controller for handling image background removal requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import {
  backgroundRemoveService,
  BackgroundRemoveService,
} from './background-remove.service.js';
import {
  BackgroundRemoveInputFile,
  BackgroundRemoveOptions,
} from './background-remove.types.js';

export class BackgroundRemoveController {
  constructor(
    private readonly service: BackgroundRemoveService = backgroundRemoveService
  ) {}

  /**
   * HTTP Handler for POST /api/v1/image/background-remove
   * Processes uploaded multipart/form-data image file and background removal options
   */
  public removeBackground = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      let fileToProcess: Express.Multer.File | undefined;

      // Extract file from req.file or req.files
      if (req.file) {
        fileToProcess = req.file;
      } else if (req.files) {
        if (Array.isArray(req.files) && req.files.length > 0) {
          fileToProcess = req.files[0];
        } else {
          const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
          if (filesMap['file'] && filesMap['file'].length > 0) {
            fileToProcess = filesMap['file'][0];
          } else if (filesMap['image'] && filesMap['image'].length > 0) {
            fileToProcess = filesMap['image'][0];
          }
        }
      }

      if (!fileToProcess || !fileToProcess.buffer) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'No image file uploaded. Please attach an image file using form-data field "file".'
        );
      }

      const input: BackgroundRemoveInputFile = {
        originalname: fileToProcess.originalname,
        buffer: fileToProcess.buffer,
        mimetype: fileToProcess.mimetype,
        size: fileToProcess.size,
      };

      const {
        mode,
        backgroundType,
        backgroundColor,
        provider,
        edgeRefinement,
        feathering,
        threshold,
        preserveMetadata,
        stripExif,
        targetFormat,
        customFilename,
      } = req.body || {};

      const options: BackgroundRemoveOptions = {
        mode,
        backgroundType,
        backgroundColor,
        provider,
        edgeRefinement,
        feathering,
        threshold,
        preserveMetadata,
        stripExif,
        targetFormat,
        customFilename,
        userId: req.user?.id,
        ipAddress: req.ip || req.socket?.remoteAddress,
        device: (req.headers['user-agent'] as string) || undefined,
        browser: (req.headers['user-agent'] as string) || undefined,
      };

      const result = await this.service.removeBackground(input, options);

      res
        .status(HTTP_STATUS.OK)
        .json(
          new ApiResponse(
            HTTP_STATUS.OK,
            'Background successfully removed from image file.',
            result
          )
        );
    }
  );
}

export const backgroundRemoveController = new BackgroundRemoveController();
