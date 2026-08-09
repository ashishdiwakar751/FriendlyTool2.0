import {
  EmailVerificationRepository,
  emailVerificationRepository,
} from '../repository/email-verification.repository.js';
import { TokenUtil } from '../utils/token.util.js';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';

export interface GenerateTokenResponse {
  rawToken: string;
  expiresAt: Date;
  email: string;
}

export interface VerifyEmailResponse {
  message: string;
  email: string;
  isVerified: boolean;
}

export class EmailVerificationService {
  constructor(
    private readonly repository: EmailVerificationRepository = emailVerificationRepository
  ) {}

  /**
   * Generates a 24-hour secure email verification token for an unverified user.
   * Stores ONLY the SHA-256 hashed token in the database.
   * @param email User email address.
   * @returns Unhashed token (for sending/testing), expiration timestamp, and email.
   */
  public async generateVerificationToken(email: string): Promise<GenerateTokenResponse> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.repository.findByEmail(normalizedEmail);

    if (!user) {
      throw new ApiError(
        HTTP_STATUS.NOT_FOUND,
        'User with this email address was not found'
      );
    }

    if (user.isVerified) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Email address is already verified'
      );
    }

    // Generate cryptographically secure random token (32 bytes hex)
    const rawToken = TokenUtil.generateRandomToken();

    // Hash token using SHA-256 before storing
    const hashedToken = TokenUtil.hashToken(rawToken);

    // Calculate 24-hour expiration timestamp
    const expiresAt = new Date(
      Date.now() + AUTH_CONSTANTS.TOKEN_EXPIRATION_MS.EMAIL_VERIFICATION
    );

    // Save hashed token and expiry in DB
    await this.repository.saveVerificationToken(
      user._id.toString(),
      hashedToken,
      expiresAt
    );

    return {
      rawToken,
      expiresAt,
      email: user.email,
    };
  }

  /**
   * Verifies an email address using a raw verification token.
   * Validates token validity, expiration, and user verification status.
   * Sets isVerified = true, emailVerifiedAt = now, and clears verification token fields.
   * @param rawToken Raw unhashed token from query/body.
   * @returns Success response details.
   */
  public async verifyEmailToken(rawToken: string): Promise<VerifyEmailResponse> {
    if (!rawToken || typeof rawToken !== 'string' || rawToken.trim() === '') {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Verification token is required'
      );
    }

    // Hash incoming token to match stored SHA-256 hash
    const hashedToken = TokenUtil.hashToken(rawToken.trim());

    // Find user by hashed verification token
    const user = await this.repository.findByHashedToken(hashedToken);

    if (!user) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Invalid or expired verification token'
      );
    }

    if (user.isVerified) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Email address is already verified'
      );
    }

    // Check token expiration
    if (!user.emailVerificationExpires || user.emailVerificationExpires < new Date()) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Verification token has expired'
      );
    }

    // Mark as verified, record timestamp, and clear token fields
    await this.repository.verifyUserAndClearToken(user._id.toString(), new Date());

    return {
      message: 'Email address verified successfully',
      email: user.email,
      isVerified: true,
    };
  }
}

export const emailVerificationService = new EmailVerificationService();
