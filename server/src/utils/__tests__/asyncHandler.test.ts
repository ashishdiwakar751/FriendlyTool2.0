import { describe, it, expect, vi } from 'vitest';
import { asyncHandler } from '../asyncHandler.js';
import { Request, Response, NextFunction } from 'express';

describe('asyncHandler', () => {
  it('should call the passed function and resolve if no error', async () => {
    const mockReq = {} as Request;
    const mockRes = {} as Response;
    const mockNext = vi.fn() as NextFunction;
    
    const mockFn = vi.fn().mockResolvedValue('success');
    
    const handler = asyncHandler(mockFn);
    
    await handler(mockReq, mockRes, mockNext);
    
    expect(mockFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should catch errors and pass them to next', async () => {
    const mockReq = {} as Request;
    const mockRes = {} as Response;
    const mockNext = vi.fn() as NextFunction;
    
    const error = new Error('Test Error');
    const mockFn = vi.fn().mockRejectedValue(error);
    
    const handler = asyncHandler(mockFn);
    
    await handler(mockReq, mockRes, mockNext);
    
    expect(mockFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
    expect(mockNext).toHaveBeenCalledWith(error);
  });
});
