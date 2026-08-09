import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import {
  resetPasswordService,
  ResetPasswordService,
} from '../service/reset-password.service.js';
import { ResetPasswordInput } from '../validators/auth.schema.js';

export class ResetPasswordController {
  constructor(
    private readonly service: ResetPasswordService = resetPasswordService
  ) {}

  /**
   * Controller handler for processing reset password request.
   * Handles POST /api/v1/auth/reset-password
   */
  public resetPassword = asyncHandler(
    async (
      req: Request<object, object, ResetPasswordInput>,
      res: Response
    ): Promise<void> => {
      const { token, newPassword } = req.body;

      logger.info('Processing reset password request');

      const result = await this.service.resetPassword(token, newPassword);

      logger.info('Password reset successfully completed');

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          result.message
        )
      );
    }
  );
}

export const resetPasswordController = new ResetPasswordController();
