import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../core/errors/ApiError.js';
import { HTTP_STATUS } from '../constants/httpStatusCodes.js';
import { RESPONSE_MESSAGES } from '../constants/messages.js';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  const error = new ApiError(
    HTTP_STATUS.NOT_FOUND,
    `${RESPONSE_MESSAGES.NOT_FOUND} - ${req.originalUrl}`,
  );
  next(error);
};
