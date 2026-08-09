import { Request, Response, CookieOptions } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { DEFAULT_COOKIE_OPTIONS } from '../constants/auth.constants.js';
import { googleLoginService, GoogleLoginService } from '../service/google-login.service.js';
import { GoogleAuthUrlOptions } from '../types/google.types.js';

export const OAUTH_COOKIE_MAX_AGE = 10 * 60 * 1000; // 10 minutes

export class GoogleLoginController {
  constructor(private readonly service: GoogleLoginService = googleLoginService) {}

  /**
   * Controller handler for initiating Google OAuth login.
   * Handles GET /api/v1/auth/google requests.
   * Generates authorization URL and sets temporary state and PKCE verifier in HTTP-only cookies.
   */
  public initiateGoogleLogin = asyncHandler(
    async (req: Request<object, object, object, GoogleAuthUrlOptions>, res: Response): Promise<void> => {
      logger.info('Processing Google login initiation controller request');

      const result = this.service.getGoogleLoginUrl(req.query);

      const cookieOptions: CookieOptions = {
        ...DEFAULT_COOKIE_OPTIONS,
        sameSite: 'lax',
        maxAge: OAUTH_COOKIE_MAX_AGE,
      };

      // Set temporary state & PKCE code verifier in secure HTTP-only cookies for callback validation
      res.cookie('google_oauth_state', result.state, cookieOptions);
      res.cookie('google_code_verifier', result.codeVerifier, cookieOptions);

      logger.info('Successfully set temporary Google OAuth state and PKCE verifier cookies');

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Google authorization URL generated successfully',
          { url: result.url }
        )
      );
    }
  );
}

export const googleLoginController = new GoogleLoginController();
