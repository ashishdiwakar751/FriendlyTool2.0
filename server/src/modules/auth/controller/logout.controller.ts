import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { logoutService, LogoutService } from '../service/logout.service.js';
import { CookieUtil } from '../utils/cookie.util.js';

export class LogoutController {
  constructor(private readonly service: LogoutService = logoutService) {}

  /**
   * Controller handler for user logout endpoint.
   * Handles POST /api/v1/auth/logout requests.
   * Clears Access Token and Refresh Token HTTP-only cookies.
   * Returns HTTP 200 with success message and no tokens or sensitive data.
   */
  public logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.id;

    logger.info(`Processing logout request for user ID: ${userId ?? 'unknown'}`);

    await this.service.logoutUser(userId);

    // Clear both Access Token and Refresh Token HTTP-only cookies
    CookieUtil.clearAuthCookies(res);

    logger.info(`Logout completed successfully for user ID: ${userId ?? 'unknown'}`);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'User logged out successfully'
      )
    );
  });
}

export const logoutController = new LogoutController();
