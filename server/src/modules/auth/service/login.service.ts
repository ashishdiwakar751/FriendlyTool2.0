import { randomUUID } from 'crypto';
import { loginRepository, LoginRepository } from '../repository/login.repository.js';
import { PasswordUtil } from '../utils/password.util.js';
import { JwtUtil } from '../utils/jwt.util.js';
import { LoginInput } from '../validators/auth.schema.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes

export interface LoginUserResponse {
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

export class LoginService {
  constructor(private readonly repository: LoginRepository = loginRepository) {}

  /**
   * Authenticates a user with email and password.
   * Performs user existence, soft-delete, account status, and lockout validations.
   * @param input Validated login credentials (email and password).
   * @returns User payload and generated JWT tokens.
   */
  public async loginUser(input: LoginInput): Promise<LoginUserResponse> {
    const normalizedEmail = input.email.toLowerCase().trim();

    logger.info(`Attempting user login for email: ${normalizedEmail}`);

    const user = await this.repository.findByEmailWithPassword(normalizedEmail);

    // 1. Check if user exists
    if (!user) {
      logger.warn(`Login failed: User not found for email: ${normalizedEmail}`);
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
    }

    // 2. Check if soft deleted
    if (user.isDeleted) {
      logger.warn(`Login failed: Account soft-deleted for email: ${normalizedEmail}`);
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
    }

    const userIdStr = user._id.toString();

    // 3. Check if account is locked
    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.accountLockedUntil.getTime() - Date.now()) / (60 * 1000)
      );
      logger.warn(
        `Login failed: Account locked for user ID: ${userIdStr}. Lock time remaining: ${remainingMinutes} mins`
      );
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        `Account is locked due to multiple failed login attempts. Please try again after ${remainingMinutes} minutes`
      );
    }

    // 4. Check account status (inactive or suspended)
    if (user.status === 'inactive') {
      logger.warn(`Login failed: Inactive account status for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is inactive. Please contact support.');
    }

    if (user.status === 'suspended') {
      logger.warn(`Login failed: Suspended account status for user ID: ${userIdStr}`);
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is suspended. Please contact support.');
    }

    // 5. Compare password
    const isPasswordValid = await PasswordUtil.compare(input.password, user.password);

    if (!isPasswordValid) {
      const updatedAttempts = user.failedLoginAttempts + 1;
      const isLockoutTriggered = updatedAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      const lockUntil = isLockoutTriggered ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null;

      await this.repository.updateUser(userIdStr, {
        failedLoginAttempts: updatedAttempts,
        accountLockedUntil: lockUntil || user.accountLockedUntil,
      });

      if (isLockoutTriggered) {
        logger.warn(
          `Account locked: Maximum failed attempts (${MAX_FAILED_LOGIN_ATTEMPTS}) reached for user ID: ${userIdStr}`
        );
        throw new ApiError(
          HTTP_STATUS.FORBIDDEN,
          'Account has been locked due to 5 consecutive failed login attempts. Please try again after 30 minutes.'
        );
      }

      logger.warn(
        `Login failed: Invalid password for user ID: ${userIdStr}. Failed attempts: ${updatedAttempts}`
      );
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
    }

    // 6. Reset failed attempts, unlock account, and update lastLogin on success
    const updatedUser = await this.repository.updateUser(userIdStr, {
      failedLoginAttempts: 0,
      accountLockedUntil: null,
      lastLogin: new Date(),
    });

    const activeUser = updatedUser || user;

    // 7. Generate Access and Refresh Tokens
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

    logger.info(`User successfully authenticated with ID: ${userIdStr}`);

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
        lastLogin: activeUser.lastLogin ?? null,
        createdAt: activeUser.createdAt,
        updatedAt: activeUser.updatedAt,
      },
      accessToken,
      refreshToken,
    };
  }
}

export const loginService = new LoginService();
