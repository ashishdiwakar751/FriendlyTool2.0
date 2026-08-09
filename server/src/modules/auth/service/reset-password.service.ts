import {
  ResetPasswordRepository,
  resetPasswordRepository,
} from '../repository/reset-password.repository.js';
import { TokenUtil } from '../utils/token.util.js';
import { PasswordUtil } from '../utils/password.util.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';

export interface ResetPasswordServiceResult {
  message: string;
}

export class ResetPasswordService {
  constructor(
    private readonly repository: ResetPasswordRepository = resetPasswordRepository
  ) {}

  /**
   * Resets user password using raw reset token.
   * Hashes token using SHA-256, verifies user and expiry, hashes new password,
   * clears reset token/expires, resets lock & login attempts, updates passwordChangedAt.
   * @param token Raw reset token provided by client.
   * @param newPassword New password to set for the user.
   */
  public async resetPassword(
    token: string,
    newPassword: string
  ): Promise<ResetPasswordServiceResult> {
    if (!token || typeof token !== 'string') {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Invalid or expired password reset token'
      );
    }

    // Hash raw token using SHA-256 to match DB storage
    const hashedToken = TokenUtil.hashToken(token);

    // Find user by hashed reset token
    const user = await this.repository.findByHashedToken(hashedToken);

    if (!user) {
      logger.warn('Password reset attempt failed: Invalid reset token');
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Invalid or expired password reset token'
      );
    }

    // Check token expiration
    if (
      !user.passwordResetExpires ||
      user.passwordResetExpires < new Date()
    ) {
      logger.warn(
        `Password reset attempt failed: Expired token for user ${user._id}`
      );
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Invalid or expired password reset token'
      );
    }

    // Hash the new password using PasswordUtil
    const hashedPassword = await PasswordUtil.hash(newPassword);

    // Update password, clear token & expiry, update passwordChangedAt, reset failed attempts & account locked
    await this.repository.resetPassword(user._id.toString(), hashedPassword);

    logger.info(`Password successfully reset for user ${user._id}`);

    return {
      message: 'Password reset successfully',
    };
  }
}

export const resetPasswordService = new ResetPasswordService();
