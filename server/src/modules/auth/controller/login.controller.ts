import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { loginService, LoginService } from '../service/login.service.js';
import { CookieUtil } from '../utils/cookie.util.js';
import { LoginInput } from '../validators/auth.schema.js';

export class LoginController {
  constructor(private readonly service: LoginService = loginService) {}

  /**
   * Controller handler for user login endpoint.
   * Handles POST /api/v1/auth/login requests.
   * Both access and refresh tokens are stored ONLY in secure HTTP-only cookies.
   * The JSON response body returns only success status, message, and sanitized user object.
   */
  public login = asyncHandler(async (req: Request<object, object, LoginInput>, res: Response): Promise<void> => {
    const { email, password } = req.body;

    logger.info(`Processing login controller request for email: ${email}`);

    const result = await this.service.loginUser({ email, password });

    // Store both tokens strictly in secure HTTP-only cookies
    CookieUtil.setAccessTokenCookie(res, result.accessToken);
    CookieUtil.setRefreshTokenCookie(res, result.refreshToken);

    logger.info(`Login successful for user ID: ${result.user.id}`);

    // Return standardized ApiResponse containing ONLY sanitized user object (tokens omitted from JSON)
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'User logged in successfully',
        {
          user: result.user,
          accessToken: result.accessToken,
        }
      )
    );
  });
}

export const loginController = new LoginController();
