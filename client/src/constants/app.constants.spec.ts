import { describe, it, expect } from 'vitest';
import {
  APP_NAME,
  DEFAULT_API_BASE_URL,
  DEFAULT_TIMEOUT_MS,
  HTTP_STATUS_CODES,
  ERROR_MESSAGES,
  USER_ROLES,
  PERMISSIONS,
} from './app.constants.js';

describe('App Constants', () => {
  it('exports expected primitives', () => {
    expect(APP_NAME).toBe('FriendlyTool');
    expect(DEFAULT_API_BASE_URL).toBe('/api/v1');
    expect(DEFAULT_TIMEOUT_MS).toBe(30000);
  });

  it('exports object constants correctly', () => {
    expect(HTTP_STATUS_CODES.OK).toBe(200);
    expect(ERROR_MESSAGES.NETWORK_ERROR).toBeDefined();
    expect(USER_ROLES.GUEST).toBe('guest');
    expect(PERMISSIONS.MANAGE_USERS).toBe('admin:users:manage');
  });
});
