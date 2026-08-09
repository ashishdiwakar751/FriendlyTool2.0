import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { uploadService, UploadService, UploadOptionsPayload } from '../service/upload.service.js';

export class UploadController {
  constructor(private readonly service: UploadService = uploadService) {}

  /**
   * HTTP Controller for single file upload endpoint.
   * Handles POST /api/v1/files/upload
   */
  public uploadSingle = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.id;
    if (!userId) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User authentication required');
    }

    if (!req.file) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No file attached to upload request');
    }

    const options: UploadOptionsPayload = {
      toolId: req.body.toolId,
      storageProvider: req.body.storageProvider,
      jobType: req.body.jobType,
    };

    logger.info(`UploadController single file upload requested by user: ${userId}`);

    const result = await this.service.uploadSingleFile(req.file, userId, options);

    const message = result.isDuplicate
      ? 'File upload completed (duplicate file detected)'
      : 'File uploaded successfully';

    res.status(HTTP_STATUS.CREATED).json(new ApiResponse(HTTP_STATUS.CREATED, message, result));
  });

  /**
   * HTTP Controller for multiple files batch upload endpoint.
   * Handles POST /api/v1/files/upload-multiple
   */
  public uploadMultiple = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.id;
    if (!userId) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User authentication required');
    }

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No files attached to upload request');
    }

    const options: UploadOptionsPayload = {
      toolId: req.body.toolId,
      storageProvider: req.body.storageProvider,
      jobType: req.body.jobType,
    };

    logger.info(`UploadController multiple files upload requested by user: ${userId} (${files.length} files)`);

    const summary = await this.service.uploadMultipleFiles(files, userId, options);

    res
      .status(HTTP_STATUS.CREATED)
      .json(new ApiResponse(HTTP_STATUS.CREATED, 'Multiple files upload batch processed', summary));
  });
}

export const uploadController = new UploadController();
