import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import {
  forgotPasswordService,
  ForgotPasswordService,
} from '../service/forgot-password.service.js';
import { ForgotPasswordInput } from '../validators/auth.schema.js';

export class ForgotPasswordController {
  constructor(
    private readonly service: ForgotPasswordService = forgotPasswordService
  ) {}

  /**
   * Controller handler for initiating forgot password flow.
   * Handles POST /api/v1/auth/forgot-password
   */
  public forgotPassword = asyncHandler(
    async (
      req: Request<object, object, ForgotPasswordInput>,
      res: Response
    ): Promise<void> => {
      const { email } = req.body;

      logger.info(`Received forgot password request for email: ${email}`);

      const result = await this.service.requestPasswordReset(email);

      logger.info('Forgot password request processed successfully');

      const isProduction = process.env.NODE_ENV === 'production';

      // Never expose the raw token in production mode
      const responseData = isProduction
        ? undefined
        : result.rawToken
          ? {
              rawToken: result.rawToken,
              expiresAt: result.expiresAt,
              email: result.email,
            }
          : undefined;

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result.message,
          responseData
        )
      );
    }
  );
}

export const forgotPasswordController = new ForgotPasswordController();
