import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ApiError } from '../core/errors/ApiError.js';
import { logger } from '../core/logger/logger.js';
import { HTTP_STATUS, HttpStatusCode } from '../constants/httpStatusCodes.js';
import { env } from '../config/env.config.js';
import { IErrorResponse } from '../interfaces/index.js';

export const globalErrorHandler: ErrorRequestHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  let statusCode: HttpStatusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message = 'Internal Server Error';
  let errors: unknown = undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = err.message;
  } else if (err.name === 'CastError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Invalid resource identifier';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    message = 'Invalid authorization token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    message = 'Authorization token expired';
  } else if (err instanceof Error) {
    message = err.message;
  }

  logger.error(`[${req.method}] ${req.originalUrl} - ${statusCode} ${message}`, {
    stack: err.stack,
    errors,
  });

  const responsePayload: IErrorResponse = {
    success: false,
    statusCode,
    message,
    ...(errors ? { errors } : {}),
    ...(env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(responsePayload);
};
