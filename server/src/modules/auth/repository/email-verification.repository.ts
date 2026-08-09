import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class EmailVerificationRepository {
  /**
   * Find user by normalized email address.
   * @param email User email address.
   */
  public async findByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim(), isDeleted: false });
  }

  /**
   * Find user by user ID.
   * @param userId User document ID.
   */
  public async findById(userId: string): Promise<IUser | null> {
    return User.findOne({ _id: userId, isDeleted: false });
  }

  /**
   * Find user by hashed email verification token.
   * Includes the selected false field emailVerificationToken.
   * @param hashedToken SHA-256 hashed verification token.
   */
  public async findByHashedToken(hashedToken: string): Promise<IUser | null> {
    return User.findOne({
      emailVerificationToken: hashedToken,
      isDeleted: false,
    }).select('+emailVerificationToken');
  }

  /**
   * Save hashed email verification token and expiration date for user.
   * @param userId User ID.
   * @param hashedToken SHA-256 hashed verification token.
   * @param expiresAt Expiration timestamp.
   */
  public async saveVerificationToken(
    userId: string,
    hashedToken: string,
    expiresAt: Date
  ): Promise<IUser | null> {
    return User.findByIdAndUpdate(
      userId,
      {
        $set: {
          emailVerificationToken: hashedToken,
          emailVerificationExpires: expiresAt,
        },
      },
      { new: true }
    );
  }

  /**
   * Mark user as email verified and clear verification token fields.
   * @param userId User ID.
   * @param verifiedAt Timestamp of verification.
   */
  public async verifyUserAndClearToken(
    userId: string,
    verifiedAt: Date = new Date()
  ): Promise<IUser | null> {
    return User.findByIdAndUpdate(
      userId,
      {
        $set: {
          isVerified: true,
          emailVerifiedAt: verifiedAt,
          emailVerificationToken: null,
          emailVerificationExpires: null,
        },
      },
      { new: true }
    );
  }
}

export const emailVerificationRepository = new EmailVerificationRepository();
