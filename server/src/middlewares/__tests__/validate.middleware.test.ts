import { describe, it, expect, vi } from 'vitest';
import { validateRequest } from '../validate.middleware.js';
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ApiError } from '../../core/errors/ApiError.js';
import { HTTP_STATUS } from '../../constants/httpStatusCodes.js';

describe('validateRequest Middleware', () => {
  const schema = z.object({
    body: z.object({
      name: z.string().min(3, 'Name is too short'),
    }),
  });

  it('should call next() when validation passes', async () => {
    const middleware = validateRequest(schema);
    const mockReq = { body: { name: 'ValidName' }, query: {}, params: {} } as unknown as Request;
    const mockRes = {} as Response;
    const mockNext = vi.fn() as NextFunction;

    await middleware(mockReq, mockRes, mockNext);
    expect(mockNext).toHaveBeenCalledWith(); // Called without errors
  });

  it('should call next(ApiError) when validation fails', async () => {
    const middleware = validateRequest(schema);
    const mockReq = { body: { name: 'A' }, query: {}, params: {} } as unknown as Request;
    const mockRes = {} as Response;
    const mockNext = vi.fn() as NextFunction;

    await middleware(mockReq, mockRes, mockNext);
    
    expect(mockNext).toHaveBeenCalledTimes(1);
    const errorArg = mockNext.mock.calls[0][0];
    expect(errorArg).toBeInstanceOf(ApiError);
    expect(errorArg.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
    expect(errorArg.errors).toEqual([{ field: 'body.name', message: 'Name is too short' }]);
  });
});
