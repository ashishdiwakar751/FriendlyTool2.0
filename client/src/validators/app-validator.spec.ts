import { describe, it, expect } from 'vitest';
import {
  paginationSchema,
  sortSchema,
  filterSchema,
  requestConfigSchema,
  fileUploadSchema,
  appConfigSchema,
  validateData,
  validateOrThrow,
} from './app-validator.js';
import { z } from 'zod';

describe('App Validators', () => {
  const testSchema = z.object({
    name: z.string().min(2),
    age: z.number().min(18),
  });

  describe('validateData', () => {
    it('returns success for valid data', () => {
      const result = validateData(testSchema, { name: 'John', age: 20 });
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ name: 'John', age: 20 });
      expect(result.errors).toBeUndefined();
    });

    it('returns failure with errors for invalid data', () => {
      const result = validateData(testSchema, { name: 'J', age: 10 });
      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.errors).toBeDefined();
      expect(result.errors?.length).toBeGreaterThan(0);
    });
  });

  describe('validateOrThrow', () => {
    it('returns data if valid', () => {
      const data = { name: 'John', age: 20 };
      expect(validateOrThrow(testSchema, data)).toEqual(data);
    });

    it('throws error if invalid', () => {
      expect(() => validateOrThrow(testSchema, { name: 'J' })).toThrow(/Validation Error/);
    });
  });

  describe('schemas', () => {
    it('validates paginationSchema', () => {
      expect(validateData(paginationSchema, {}).data).toEqual({ page: 1, limit: 10 });
      expect(validateData(paginationSchema, { page: 2, limit: 50 }).data).toEqual({ page: 2, limit: 50 });
    });

    it('validates sortSchema', () => {
      expect(validateData(sortSchema, { sortBy: 'id' }).data).toEqual({ sortBy: 'id', sortOrder: 'asc' });
    });
  });
});
