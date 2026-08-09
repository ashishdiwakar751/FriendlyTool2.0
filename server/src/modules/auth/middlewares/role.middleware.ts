import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../../../interfaces/user.interface.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ROLE_HIERARCHY } from '../constants/auth.constants.js';

export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required'));
    }

    const hasAllowedRole = allowedRoles.includes(req.user.role);

    if (!hasAllowedRole) {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          `Access denied. Required role: [${allowedRoles.join(', ')}]`
        )
      );
    }

    next();
  };
};

export const authorizeMinimumRole = (minimumRole: UserRole) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required'));
    }

    const userRoleRank = ROLE_HIERARCHY[req.user.role] ?? 0;
    const minimumRoleRank = ROLE_HIERARCHY[minimumRole] ?? 0;

    if (userRoleRank < minimumRoleRank) {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          `Access denied. Minimum role level required: ${minimumRole}`
        )
      );
    }

    next();
  };
};
