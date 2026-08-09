import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import {
  emailVerificationService,
  EmailVerificationService,
} from '../service/email-verification.service.js';
import { VerifyEmailInput } from '../validators/auth.schema.js';

export class EmailVerificationController {
  constructor(
    private readonly service: EmailVerificationService = emailVerificationService
  ) {}

  /**
   * Controller handler for verifying user email with token.
   * Handles POST /api/v1/auth/verify-email
   */
  public verifyEmail = asyncHandler(
    async (
      req: Request<object, object, VerifyEmailInput, { token?: string }>,
      res: Response
    ): Promise<void> => {
      const token = req.body.token || req.query.token || '';

      logger.info('Initiating email verification process');

      const result = await this.service.verifyEmailToken(token);

      logger.info(`Email verification successful for email: ${result.email}`);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result.message,
          result
        )
      );
    }
  );

  /**
   * Controller handler for generating / resending an email verification token.
   * Handles POST /api/v1/auth/generate-verification-token
   */
  public generateVerificationToken = asyncHandler(
    async (
      req: Request<object, object, { email: string }>,
      res: Response
    ): Promise<void> => {
      const { email } = req.body;

      logger.info(`Initiating verification token generation for email: ${email}`);

      const result = await this.service.generateVerificationToken(email);

      logger.info(`Verification token successfully generated for email: ${email}`);

      const isProduction = process.env.NODE_ENV === 'production';
      const responseData = isProduction
        ? { expiresAt: result.expiresAt, email: result.email }
        : result;

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Verification token generated successfully',
          responseData
        )
      );
    }
  );
}

export const emailVerificationController = new EmailVerificationController();
