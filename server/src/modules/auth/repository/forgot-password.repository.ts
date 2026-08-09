import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class ForgotPasswordRepository {
  /**
   * Find user by normalized email address.
   * @param email User email address.
   */
  public async findByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim(), isDeleted: false });
  }

  /**
   * Clears any existing password reset token and expiry for user.
   * @param userId User document ID.
   */
  public async clearResetToken(userId: string): Promise<IUser | null> {
    return User.findByIdAndUpdate(
      userId,
      {
        $set: {
          passwordResetToken: null,
          passwordResetExpires: null,
        },
      },
      { new: true }
    );
  }

  /**
   * Saves hashed password reset token and 1-hour expiration timestamp.
   * Ensures previous reset token is cleared before setting the new one.
   * @param userId User document ID.
   * @param hashedToken SHA-256 hashed password reset token.
   * @param expiresAt Expiration Date (1 hour from generation).
   */
  public async saveResetToken(
    userId: string,
    hashedToken: string,
    expiresAt: Date
  ): Promise<IUser | null> {
    return User.findByIdAndUpdate(
      userId,
      {
        $set: {
          passwordResetToken: hashedToken,
          passwordResetExpires: expiresAt,
        },
      },
      { new: true }
    );
  }
}

export const forgotPasswordRepository = new ForgotPasswordRepository();
