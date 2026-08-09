import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { meService, MeService } from '../service/me.service.js';

export class MeController {
  constructor(private readonly service: MeService = meService) {}

  /**
   * Controller handler for GET /api/v1/auth/me endpoint.
   * Returns authenticated user profile object.
   */
  public getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication token required');
    }

    logger.info(`Processing GET /api/v1/auth/me request for user ID: ${userId}`);

    const user = await this.service.getAuthenticatedUser(userId);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Authenticated user fetched successfully',
        user
      )
    );
  });
}

export const meController = new MeController();
