import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { ApiResponse } from '../ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';

describe('ApiResponse', () => {
  const mockDate = new Date('2026-01-01T00:00:00Z');

  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(mockDate);
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it('should create a successful response', () => {
    const data = { id: 1, name: 'Test' };
    const response = new ApiResponse(HTTP_STATUS.OK, 'Success', data);

    expect(response.success).toBe(true);
    expect(response.statusCode).toBe(HTTP_STATUS.OK);
    expect(response.message).toBe('Success');
    expect(response.data).toEqual(data);
    expect(response.errors).toBeUndefined();
    expect(response.timestamp).toBe(mockDate.toISOString());
  });

  it('should create an error response', () => {
    const errors = { field: 'invalid' };
    const response = new ApiResponse(HTTP_STATUS.BAD_REQUEST, 'Validation Failed', undefined, errors);

    expect(response.success).toBe(false);
    expect(response.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
    expect(response.message).toBe('Validation Failed');
    expect(response.data).toBeUndefined();
    expect(response.errors).toEqual(errors);
    expect(response.timestamp).toBe(mockDate.toISOString());
  });
});
