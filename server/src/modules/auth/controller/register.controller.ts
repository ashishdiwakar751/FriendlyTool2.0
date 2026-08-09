import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { registerService, RegisterService } from '../service/register.service.js';
import { CookieUtil } from '../utils/cookie.util.js';
import { RegisterInput } from '../validators/auth.schema.js';

export class RegisterController {
  constructor(private readonly service: RegisterService = registerService) {}

  /**
   * Controller handler for user registration endpoint.
   * Handles POST /api/v1/auth/register requests.
   * Both access and refresh tokens are stored in secure HTTP-only cookies.
   */
  public register = asyncHandler(async (req: Request<object, object, RegisterInput>, res: Response): Promise<void> => {
    const { name, email, password } = req.body;

    logger.info(`Initiating user registration for email: ${email}`);

    const result = await this.service.registerUser({ name, email, password });

    // Store both tokens strictly in secure HTTP-only cookies
    CookieUtil.setAccessTokenCookie(res, result.accessToken);
    CookieUtil.setRefreshTokenCookie(res, result.refreshToken);

    logger.info(`User successfully registered with ID: ${result.user.id}`);

    res.status(HTTP_STATUS.CREATED).json(
      new ApiResponse(
        HTTP_STATUS.CREATED,
        'User registered successfully',
        {
          user: result.user,
          accessToken: result.accessToken,
        }
      )
    );
  });
}

export const registerController = new RegisterController();

