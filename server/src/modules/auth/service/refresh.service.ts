import { randomUUID } from 'crypto';
import { refreshRepository, RefreshRepository } from '../repository/refresh.repository.js';
import { JwtUtil } from '../utils/jwt.util.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';

export interface RefreshTokenResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    isVerified: boolean;
    isPremium: boolean;
    loginProvider: string;
    lastLogin: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };
  accessToken: string;
  refreshToken: string;
}

export class RefreshService {
  constructor(private readonly repository: RefreshRepository = refreshRepository) {}

  /**
   * Refreshes access token and rotates refresh token for a user.
   * Verifies existing refresh token, validates user existence & account status,
   * and issues new access and rotated refresh tokens.
   *
   * @param refreshToken Incoming refresh token from HTTP-only cookie.
   * @returns Sanitized user object and new tokens.
   */
  public async refreshTokens(refreshToken: string): Promise<RefreshTokenResponse> {
    logger.info('Attempting to refresh tokens');

    // 1. Verify Refresh Token (JwtUtil throws ApiError 401 if invalid/expired)
    const decoded = JwtUtil.verifyRefreshToken(refreshToken);
    const userIdStr = decoded.userId;

    // 2. Query user from database
    const user = await this.repository.findById(userIdStr);

    // 3. Check user existence
    if (!user) {
      logger.warn(`Refresh token failed: User not found for ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User not found');
    }

    // 4. Check if user is soft-deleted
    if (user.isDeleted) {
      logger.warn(`Refresh token failed: User account deleted for ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account no longer exists');
    }

    // 5. Check account status
    if (user.status === 'inactive') {
      logger.warn(`Refresh token failed: Account inactive for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is inactive. Please contact support.');
    }

    if (user.status === 'suspended') {
      logger.warn(`Refresh token failed: Account suspended for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is suspended. Please contact support.');
    }

    // 6. Generate NEW Access Token
    const newAccessToken = JwtUtil.generateAccessToken({
      userId: userIdStr,
      email: user.email,
      role: user.role,
      status: user.status,
    });

    // 7. Rotate Refresh Token (Generate NEW Refresh Token with fresh tokenId)
    const newRefreshToken = JwtUtil.generateRefreshToken({
      userId: userIdStr,
      tokenId: randomUUID(),
    });

    logger.info(`Tokens successfully refreshed and rotated for user ID: ${userIdStr}`);

    return {
      user: {
        id: userIdStr,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        isPremium: user.isPremium,
        loginProvider: user.loginProvider,
        lastLogin: user.lastLogin ?? null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }
}

export const refreshService = new RefreshService();
