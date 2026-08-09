import {
  ForgotPasswordRepository,
  forgotPasswordRepository,
} from '../repository/forgot-password.repository.js';
import { TokenUtil } from '../utils/token.util.js';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';

export interface ForgotPasswordServiceResult {
  message: string;
  rawToken?: string;
  expiresAt?: Date;
  email?: string;
}

export class ForgotPasswordService {
  constructor(
    private readonly repository: ForgotPasswordRepository = forgotPasswordRepository
  ) {}

  /**
   * Processes a forgot password request.
   * Generates a 32-byte secure random reset token and stores SHA-256 hash with 1-hour expiry.
   * Prevents account enumeration by returning identical success responses for non-existent,
   * unverified, inactive, suspended, or deleted users.
   * @param email User email address.
   * @returns Result containing standard message and optional raw token (service-level only).
   */
  public async requestPasswordReset(email: string): Promise<ForgotPasswordServiceResult> {
    const defaultResponse: ForgotPasswordServiceResult = {
      message: 'If an account with that email address exists, a password reset link has been sent.',
    };

    if (!email || typeof email !== 'string') {
      return defaultResponse;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.repository.findByEmail(normalizedEmail);

    // Reject non-existent users without leaking user existence
    if (!user) {
      return defaultResponse;
    }

    // Reject deleted users
    if (user.isDeleted) {
      return defaultResponse;
    }

    // Reject users without verified email
    if (!user.isVerified) {
      return defaultResponse;
    }

    // Reject inactive, suspended, or non-active users
    if (user.status !== 'active') {
      return defaultResponse;
    }

    // Clear previous reset token before generating a new one
    await this.repository.clearResetToken(user._id.toString());

    // Generate secure random reset token (32 bytes)
    const rawToken = TokenUtil.generateRandomToken(32);

    // Hash token using SHA-256 before storing
    const hashedToken = TokenUtil.hashToken(rawToken);

    // Token expiry: 1 hour (60 * 60 * 1000 ms)
    const expiresAt = new Date(
      Date.now() + AUTH_CONSTANTS.TOKEN_EXPIRATION_MS.PASSWORD_RESET
    );

    // Persist SHA-256 hashed token and expiry in DB
    await this.repository.saveResetToken(user._id.toString(), hashedToken, expiresAt);

    return {
      message: defaultResponse.message,
      rawToken,
      expiresAt,
      email: user.email,
    };
  }
}

export const forgotPasswordService = new ForgotPasswordService();
