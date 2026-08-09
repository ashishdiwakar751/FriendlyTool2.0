import { describe, it, expect } from 'vitest';
import { healthCheckSchema } from '../health.validator.js';

describe('healthCheckSchema', () => {
  it('should validate empty query', () => {
    const result = healthCheckSchema.safeParse({ query: {} });
    expect(result.success).toBe(true);
  });

  it('should validate query with verbose=true', () => {
    const result = healthCheckSchema.safeParse({ query: { verbose: 'true' } });
    expect(result.success).toBe(true);
  });

  it('should validate query with verbose=false', () => {
    const result = healthCheckSchema.safeParse({ query: { verbose: 'false' } });
    expect(result.success).toBe(true);
  });

  it('should fail validation with invalid verbose value', () => {
    const result = healthCheckSchema.safeParse({ query: { verbose: 'yes' } });
    expect(result.success).toBe(false);
  });
});
