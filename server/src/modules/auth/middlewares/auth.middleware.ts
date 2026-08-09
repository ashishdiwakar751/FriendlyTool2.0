import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { JwtUtil } from '../utils/jwt.util.js';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';
import { User } from '../../../models/user.model.js';

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies[AUTH_CONSTANTS.COOKIES.ACCESS_TOKEN_NAME]) {
      token = req.cookies[AUTH_CONSTANTS.COOKIES.ACCESS_TOKEN_NAME];
    }

    if (!token) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication token required');
    }

    const decoded = JwtUtil.verifyAccessToken(token);

    const user = await User.findById(decoded.userId).select(
      'email role status isVerified isPremium isDeleted passwordChangedAt'
    );

    if (!user || user.isDeleted) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authenticated user no longer exists');
    }

    if (user.passwordChangedAt && decoded.iat) {
      const passwordChangedTimestamp = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (decoded.iat < passwordChangedTimestamp) {
        throw new ApiError(
          HTTP_STATUS.UNAUTHORIZED,
          'User recently changed password. Please log in again.'
        );
      }
    }

    if (user.status === 'suspended') {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account has been suspended');
    }

    if (user.status === 'inactive') {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Account is inactive');
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      status: user.status,
      isVerified: user.isVerified,
      isPremium: user.isPremium,
    };

    req.token = token;

    next();
  } catch (error) {
    next(error);
  }
};

export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies[AUTH_CONSTANTS.COOKIES.ACCESS_TOKEN_NAME]) {
      token = req.cookies[AUTH_CONSTANTS.COOKIES.ACCESS_TOKEN_NAME];
    }

    if (token) {
      try {
        const decoded = JwtUtil.verifyAccessToken(token);
        const user = await User.findById(decoded.userId).select(
          'email role status isVerified isPremium isDeleted passwordChangedAt'
        );

        if (user && !user.isDeleted && user.status !== 'suspended' && user.status !== 'inactive') {
          if (user.passwordChangedAt && decoded.iat) {
            const passwordChangedTimestamp = Math.floor(user.passwordChangedAt.getTime() / 1000);
            if (decoded.iat < passwordChangedTimestamp) {
              return next();
            }
          }

          req.user = {
            id: user._id.toString(),
            email: user.email,
            role: user.role,
            status: user.status,
            isVerified: user.isVerified,
            isPremium: user.isPremium,
          };
          req.token = token;
        }
      } catch {
        // Soft fail for optional authentication
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};
