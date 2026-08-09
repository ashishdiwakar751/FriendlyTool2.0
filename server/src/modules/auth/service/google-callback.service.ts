import { randomUUID } from 'crypto';
import {
  exchangeCodeForTokens,
  fetchGoogleUserProfile,
  verifyOAuthState,
} from '../utils/google.util.js';
import {
  googleCallbackRepository,
  GoogleCallbackRepository,
} from '../repository/google-callback.repository.js';
import { JwtUtil } from '../utils/jwt.util.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { IUser } from '../../../interfaces/user.interface.js';

export interface GoogleCallbackInput {
  code: string;
  state: string;
  storedState?: string;
  codeVerifier?: string;
}

export interface GoogleCallbackResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    isVerified: boolean;
    isPremium: boolean;
    loginProvider: string;
    profileImage?: string;
    lastLogin: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };
  accessToken: string;
  refreshToken: string;
}

export class GoogleCallbackService {
  constructor(private readonly repository: GoogleCallbackRepository = googleCallbackRepository) {}

  /**
   * Processes the Google OAuth 2.0 callback logic:
   * 1. Verifies state parameter and PKCE code_verifier.
   * 2. Exchanges code for tokens.
   * 3. Fetches Google user profile.
   * 4. Finds, creates, or links the user account.
   * 5. Enforces account status checks.
   * 6. Updates lastLogin and returns user payload & JWT tokens.
   */
  public async handleGoogleCallback(input: GoogleCallbackInput): Promise<GoogleCallbackResponse> {
    logger.info('Processing Google OAuth callback service execution');

    // 1. Verify OAuth State
    if (!input.state || !input.storedState || !verifyOAuthState(input.state, input.storedState)) {
      logger.warn('Google OAuth callback failed: State parameter mismatch or missing state cookie');
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired OAuth state parameter');
    }

    // 2. Verify PKCE code_verifier
    if (!input.codeVerifier) {
      logger.warn('Google OAuth callback failed: Missing PKCE code_verifier cookie');
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Missing PKCE code verifier');
    }

    // 3. Exchange authorization code for Google tokens
    logger.info('Exchanging authorization code for Google OAuth tokens');
    const tokens = await exchangeCodeForTokens({
      code: input.code,
      codeVerifier: input.codeVerifier,
    });

    // 4. Fetch Google user profile
    logger.info('Fetching Google user profile using access token');
    const profile = await fetchGoogleUserProfile(tokens.access_token);
    const normalizedEmail = profile.email.toLowerCase().trim();

    logger.info(`Google OAuth profile retrieved for email: ${normalizedEmail}`);

    // 5. Find existing user by googleId or email
    let user: IUser | null = await this.repository.findByGoogleId(profile.sub);

    if (!user) {
      user = await this.repository.findByEmail(normalizedEmail);

      if (user) {
        // Link Google ID to existing account if email matches
        logger.info(`Linking Google ID to existing account for user ID: ${user._id.toString()}`);
        user = await this.repository.linkGoogleAccount(
          user._id.toString(),
          profile.sub,
          profile.picture
        );
      } else {
        // Create new user account if no existing user found
        logger.info(`Creating new Google OAuth user account for email: ${normalizedEmail}`);
        user = await this.repository.createGoogleUser({
          name: profile.name,
          email: normalizedEmail,
          googleId: profile.sub,
          profileImage: profile.picture,
        });
      }
    }

    if (!user) {
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to process Google user account');
    }

    const userIdStr = user._id.toString();

    // 6. Account Status & Lockout Validations
    if (user.isDeleted) {
      logger.warn(`Google OAuth failed: Soft-deleted account for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid account status');
    }

    if (user.status === 'inactive') {
      logger.warn(`Google OAuth failed: Inactive account for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is inactive. Please contact support.');
    }

    if (user.status === 'suspended') {
      logger.warn(`Google OAuth failed: Suspended account for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is suspended. Please contact support.');
    }

    // 7. Update lastLogin timestamp
    const updatedUser = await this.repository.updateLastLogin(userIdStr);
    const activeUser = updatedUser || user;

    // 8. Generate Access and Refresh JWT Tokens
    const accessToken = JwtUtil.generateAccessToken({
      userId: userIdStr,
      email: activeUser.email,
      role: activeUser.role,
      status: activeUser.status,
    });

    const refreshToken = JwtUtil.generateRefreshToken({
      userId: userIdStr,
      tokenId: randomUUID(),
    });

    logger.info(`Google OAuth authentication successful for user ID: ${userIdStr}`);

    return {
      user: {
        id: userIdStr,
        name: activeUser.name,
        email: activeUser.email,
        role: activeUser.role,
        status: activeUser.status,
        isVerified: activeUser.isVerified,
        isPremium: activeUser.isPremium,
        loginProvider: activeUser.loginProvider,
        profileImage: activeUser.profileImage,
        lastLogin: activeUser.lastLogin ?? null,
        createdAt: activeUser.createdAt,
        updatedAt: activeUser.updatedAt,
      },
      accessToken,
      refreshToken,
    };
  }
}

export const googleCallbackService = new GoogleCallbackService();
