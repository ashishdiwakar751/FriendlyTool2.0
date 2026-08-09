import { describe, it, expect } from 'vitest';
import { ApiError } from '../ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';

describe('ApiError', () => {
  it('should create an ApiError with default values', () => {
    const error = new ApiError();
    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
    expect(error.message).toBe('Internal Server Error');
    expect(error.isOperational).toBe(true);
    expect(error.errors).toBeUndefined();
    expect(error.stack).toBeDefined();
  });

  it('should create an ApiError with custom values', () => {
    const customErrors = { field: 'is required' };
    const error = new ApiError(HTTP_STATUS.BAD_REQUEST, 'Bad Request', customErrors, false);
    
    expect(error.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
    expect(error.message).toBe('Bad Request');
    expect(error.isOperational).toBe(false);
    expect(error.errors).toEqual(customErrors);
  });

  it('should use provided stack trace', () => {
    const customStack = 'Error: Custom Stack\n    at Object.<anonymous> (/test/file.js:1:1)';
    const error = new ApiError(HTTP_STATUS.NOT_FOUND, 'Not Found', undefined, true, customStack);
    
    expect(error.stack).toBe(customStack);
  });
});
