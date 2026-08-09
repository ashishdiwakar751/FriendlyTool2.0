import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest';
import { globalErrorHandler } from '../error.middleware.js';
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../../core/errors/ApiError.js';
import { HTTP_STATUS } from '../../constants/httpStatusCodes.js';
import { logger } from '../../core/logger/logger.js';
import { env } from '../../config/env.config.js';

vi.mock('../../core/logger/logger.js', () => ({
  logger: {
    error: vi.fn(),
  },
}));

vi.mock('../../config/env.config.js', () => ({
  env: {
    NODE_ENV: 'test',
  },
}));

describe('globalErrorHandler Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  const mockDate = new Date('2026-01-01T00:00:00Z');

  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(mockDate);
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    mockReq = { method: 'GET', originalUrl: '/test' };
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    mockNext = vi.fn();
    vi.clearAllMocks();
  });

  it('should handle ApiError correctly', () => {
    const error = new ApiError(HTTP_STATUS.BAD_REQUEST, 'Custom Error', { field: 'invalid' });
    globalErrorHandler(error, mockReq as Request, mockRes as Response, mockNext);

    expect(logger.error).toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Custom Error',
      errors: { field: 'invalid' },
      timestamp: mockDate.toISOString(),
    }));
  });

  it('should handle ValidationError (e.g., Mongoose)', () => {
    const error = new Error('Validation failed');
    error.name = 'ValidationError';

    globalErrorHandler(error, mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Validation failed',
    }));
  });

  it('should handle JsonWebTokenError', () => {
    const error = new Error('jwt malformed');
    error.name = 'JsonWebTokenError';

    globalErrorHandler(error, mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(HTTP_STATUS.UNAUTHORIZED);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: 'Invalid authorization token',
    }));
  });

  it('should fallback to 500 Internal Server Error for generic errors', () => {
    const error = new Error('Something went wrong');

    globalErrorHandler(error, mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(HTTP_STATUS.INTERNAL_SERVER_ERROR);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong',
    }));
  });

  it('should include stack trace in development mode', () => {
    env.NODE_ENV = 'development';
    const error = new Error('Dev Error');

    globalErrorHandler(error, mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      stack: expect.any(String),
    }));

    env.NODE_ENV = 'test'; // Restore
  });
});
