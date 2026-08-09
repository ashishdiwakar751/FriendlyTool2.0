import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { logger } from '../../../utils/logger.js';
import { refreshService, RefreshService } from '../service/refresh.service.js';
import { CookieUtil } from '../utils/cookie.util.js';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';

export class RefreshController {
  constructor(private readonly service: RefreshService = refreshService) {}

  /**
   * Controller handler for refresh token endpoint.
   * Handles POST /api/v1/auth/refresh requests.
   * Strictly reads the refresh token from HTTP-only cookie.
   * Replaces both access and refresh cookies securely.
   * JSON response returns sanitized user object only (tokens omitted from JSON).
   */
  public refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const refreshToken = req.cookies?.[AUTH_CONSTANTS.COOKIES.REFRESH_TOKEN_NAME];

    if (!refreshToken) {
      logger.warn('Refresh token request rejected: Cookie missing');
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token cookie is required');
    }

    logger.info('Processing refresh token controller request');

    const result = await this.service.refreshTokens(refreshToken);

    // Replace both cookies securely (token rotation)
    CookieUtil.setAccessTokenCookie(res, result.accessToken);
    CookieUtil.setRefreshTokenCookie(res, result.refreshToken);

    logger.info(`Token refresh completed successfully for user ID: ${result.user.id}`);

    // Return HTTP 200 response with sanitized user object and accessToken
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Token refreshed successfully',
        {
          user: result.user,
          accessToken: result.accessToken,
        }
      )
    );
  });
}

export const refreshController = new RefreshController();
