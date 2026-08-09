/**
 * Image Background Change Tool - Controller
 * Express HTTP controller for handling image background change requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths or secrets.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import {
  backgroundChangeService,
  BackgroundChangeService,
} from './background-change.service.js';
import {
  BackgroundChangeInputFile,
  BackgroundChangeOptions,
} from './background-change.types.js';

export class BackgroundChangeController {
  constructor(
    private readonly service: BackgroundChangeService = backgroundChangeService
  ) {}

  /**
   * HTTP Handler for POST /api/v1/image/background-change
   * Processes uploaded multipart/form-data image file and background change options
   */
  public changeBackground = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      let mainFile: Express.Multer.File | undefined;
      let bgFile: Express.Multer.File | undefined;

      // Extract files from req.file or req.files
      if (req.file) {
        mainFile = req.file;
      } else if (req.files) {
        if (Array.isArray(req.files)) {
          if (req.files.length > 0) mainFile = req.files[0];
          if (req.files.length > 1) bgFile = req.files[1];
        } else {
          const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
          if (filesMap['file'] && filesMap['file'].length > 0) {
            mainFile = filesMap['file'][0];
          } else if (filesMap['image'] && filesMap['image'].length > 0) {
            mainFile = filesMap['image'][0];
          } else if (filesMap['baseImage'] && filesMap['baseImage'].length > 0) {
            mainFile = filesMap['baseImage'][0];
          }

          if (filesMap['bgFile'] && filesMap['bgFile'].length > 0) {
            bgFile = filesMap['bgFile'][0];
          } else if (filesMap['backgroundImage'] && filesMap['backgroundImage'].length > 0) {
            bgFile = filesMap['backgroundImage'][0];
          } else if (filesMap['customBg'] && filesMap['customBg'].length > 0) {
            bgFile = filesMap['customBg'][0];
          } else if (filesMap['background'] && filesMap['background'].length > 0) {
            bgFile = filesMap['background'][0];
          }
        }
      }

      if (!mainFile || !mainFile.buffer) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'No image file uploaded. Please attach an image file using form-data field "file".'
        );
      }

      const input: BackgroundChangeInputFile = {
        originalname: mainFile.originalname,
        buffer: mainFile.buffer,
        mimetype: mainFile.mimetype,
        size: mainFile.size,
      };

      const bgInput: BackgroundChangeInputFile | undefined = bgFile && bgFile.buffer
        ? {
            originalname: bgFile.originalname,
            buffer: bgFile.buffer,
            mimetype: bgFile.mimetype,
            size: bgFile.size,
          }
        : undefined;

      const {
        backgroundType,
        backgroundColor,
        gradientColors,
        gradientDirection,
        blurSigma,
        patternType,
        patternColor,
        patternBgColor,
        patternScale,
        edgeRefinement,
        feathering,
        threshold,
        shadowBlending,
        preserveMetadata,
        stripExif,
        targetFormat,
        customFilename,
      } = req.body || {};

      const options: BackgroundChangeOptions = {
        backgroundType,
        backgroundColor,
        gradientColors,
        gradientDirection,
        blurSigma,
        patternType,
        patternColor,
        patternBgColor,
        patternScale,
        edgeRefinement,
        feathering,
        threshold,
        shadowBlending,
        preserveMetadata,
        stripExif,
        targetFormat,
        customFilename,
        userId: req.user?.id,
        ipAddress: req.ip || req.socket?.remoteAddress,
        device: (req.headers['user-agent'] as string) || undefined,
        browser: (req.headers['user-agent'] as string) || undefined,
      };

      const result = await this.service.changeBackground(input, options, bgInput);

      res
        .status(HTTP_STATUS.OK)
        .json(
          new ApiResponse(
            HTTP_STATUS.OK,
            'Image background successfully changed.',
            result
          )
        );
    }
  );
}

export const backgroundChangeController = new BackgroundChangeController();
