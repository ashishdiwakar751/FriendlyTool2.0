import { describe, it, expect } from 'vitest';
import { logger } from '../logger.js';
import winston from 'winston';

describe('Logger', () => {
  it('should create a winston logger instance', () => {
    expect(logger).toBeDefined();
    // In winston 3, loggers are derived from winston.Logger
    expect(logger).toHaveProperty('info');
    expect(logger).toHaveProperty('error');
    expect(logger).toHaveProperty('warn');
  });
});
