import { Request, Response, CookieOptions } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { CookieUtil } from '../utils/cookie.util.js';
import { DEFAULT_COOKIE_OPTIONS } from '../constants/auth.constants.js';
import {
  googleCallbackService,
  GoogleCallbackService,
} from '../service/google-callback.service.js';
import { GoogleCallbackQueryInput } from '../validators/google.schema.js';

export class GoogleCallbackController {
  constructor(private readonly service: GoogleCallbackService = googleCallbackService) { }

  /**
   * Controller handler for Google OAuth 2.0 callback endpoint.
   * Handles GET /api/v1/auth/google/callback requests.
   * Verifies OAuth state and PKCE verifier cookies, authenticates/creates user,
   * sets session tokens in secure HTTP-only cookies, clears temporary OAuth cookies,
   * and returns sanitized user JSON response.
   */
  public handleCallback = asyncHandler(
    async (
      req: Request<object, object, { code?: string; state?: string; error?: string; error_description?: string }, GoogleCallbackQueryInput>,
      res: Response
    ): Promise<void> => {
      const code = (req.query.code || req.body?.code) as string | undefined;
      const state = (req.query.state || req.body?.state) as string | undefined;
      const error = (req.query.error || req.body?.error) as string | undefined;
      const error_description = (req.query.error_description || req.body?.error_description) as string | undefined;

      logger.info('Processing Google callback controller request');

      if (error) {
        logger.warn(`Google OAuth authorization error returned: ${error} - ${error_description}`);
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Google OAuth authorization error: ${error_description || error}`
        );
      }

      if (!code || !state) {
        logger.warn('Google callback request missing code or state query parameters');
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Missing authorization code or state parameter');
      }

      const storedState = req.cookies?.google_oauth_state;
      const codeVerifier = req.cookies?.google_code_verifier;

      const result = await this.service.handleGoogleCallback({
        code,
        state,
        storedState,
        codeVerifier,
      });

      // Clear temporary OAuth state and PKCE cookies
      const clearOptions: CookieOptions = {
        ...DEFAULT_COOKIE_OPTIONS,
        sameSite: 'lax',
        maxAge: 0,
      };

      res.clearCookie('google_oauth_state', clearOptions);
      res.clearCookie('google_code_verifier', clearOptions);

      // Set access and refresh tokens in secure HTTP-only cookies
      CookieUtil.setAccessTokenCookie(res, result.accessToken);
      CookieUtil.setRefreshTokenCookie(res, result.refreshToken);

      logger.info(`Google callback processed successfully for user ID: ${result.user.id}`);

      const isJsonRequest = req.method === 'POST' || req.headers.accept?.includes('application/json');
      if (isJsonRequest) {
        res.status(HTTP_STATUS.OK).json(
          new ApiResponse(
            HTTP_STATUS.OK,
            'Google authentication successful',
            {
              user: result.user,
              accessToken: result.accessToken,
            }
          )
        );
        return;
      }

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      res.redirect(`${frontendUrl}/auth/google/callback`);
    }
  );
}

export const googleCallbackController = new GoogleCallbackController();
