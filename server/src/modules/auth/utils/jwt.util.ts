import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../../config/env.config.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { JwtAccessTokenPayload, JwtRefreshTokenPayload } from '../types/auth.types.js';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';

export class JwtUtil {
  private static readonly accessSecret: string = env.JWT_SECRET;
  private static readonly refreshSecret: string = `${env.JWT_SECRET}_refresh`;

  public static generateAccessToken(
    payload: Omit<JwtAccessTokenPayload, 'tokenType' | 'iat' | 'exp'>,
    options?: SignOptions
  ): string {
    const fullPayload: JwtAccessTokenPayload = {
      ...payload,
      tokenType: 'access',
    };

    const signOptions: SignOptions = {
      expiresIn: (env.JWT_EXPIRES_IN || AUTH_CONSTANTS.TOKEN_EXPIRATION.ACCESS_TOKEN) as SignOptions['expiresIn'],
      ...options,
    };

    return jwt.sign(fullPayload, this.accessSecret, signOptions);
  }

  public static generateRefreshToken(
    payload: Omit<JwtRefreshTokenPayload, 'tokenType' | 'iat' | 'exp'>,
    options?: SignOptions
  ): string {
    const fullPayload: JwtRefreshTokenPayload = {
      ...payload,
      tokenType: 'refresh',
    };

    const signOptions: SignOptions = {
      expiresIn: AUTH_CONSTANTS.TOKEN_EXPIRATION.REFRESH_TOKEN as SignOptions['expiresIn'],
      ...options,
    };

    return jwt.sign(fullPayload, this.refreshSecret, signOptions);
  }

  public static verifyAccessToken(token: string): JwtAccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.accessSecret) as JwtAccessTokenPayload;
      if (decoded.tokenType !== 'access') {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid token type');
      }
      return decoded;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Access token has expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid access token');
      }
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Token verification failed');
    }
  }

  public static verifyRefreshToken(token: string): JwtRefreshTokenPayload {
    try {
      const decoded = jwt.verify(token, this.refreshSecret) as JwtRefreshTokenPayload;
      if (decoded.tokenType !== 'refresh') {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid refresh token type');
      }
      return decoded;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token has expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid refresh token');
      }
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token verification failed');
    }
  }

  public static decodeToken<T = unknown>(token: string): T | null {
    try {
      return jwt.decode(token) as T;
    } catch {
      return null;
    }
  }
}
