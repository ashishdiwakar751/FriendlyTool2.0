import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class ResetPasswordRepository {
  /**
   * Find user by hashed password reset token.
   * Includes the selected false field passwordResetToken.
   * @param hashedToken SHA-256 hashed password reset token.
   */
  public async findByHashedToken(hashedToken: string): Promise<IUser | null> {
    return User.findOne({
      passwordResetToken: hashedToken,
      isDeleted: false,
    }).select('+passwordResetToken');
  }

  /**
   * Updates user's password, clears reset token fields, updates passwordChangedAt,
   * resets failed login attempts, and clears account lock.
   * @param userId User document ID.
   * @param hashedPassword Bcrypt hashed new password.
   */
  public async resetPassword(
    userId: string,
    hashedPassword: string
  ): Promise<IUser | null> {
    return User.findByIdAndUpdate(
      userId,
      {
        $set: {
          password: hashedPassword,
          passwordResetToken: null,
          passwordResetExpires: null,
          passwordChangedAt: new Date(),
          failedLoginAttempts: 0,
          accountLockedUntil: null,
        },
      },
      { new: true }
    );
  }
}

export const resetPasswordRepository = new ResetPasswordRepository();
