import { describe, it, expect } from 'vitest';
import { authApi } from './auth.api.js';

describe('Auth API (RTK Query)', () => {
  it('should create authApi with expected endpoints', () => {
    expect(authApi).toBeDefined();
    expect(authApi.endpoints.login).toBeDefined();
    expect(authApi.endpoints.register).toBeDefined();
    expect(authApi.endpoints.forgotPassword).toBeDefined();
    expect(authApi.endpoints.resetPassword).toBeDefined();
    expect(authApi.endpoints.verifyEmail).toBeDefined();
    expect(authApi.endpoints.getGoogleLoginUrl).toBeDefined();
    expect(authApi.endpoints.handleGoogleCallback).toBeDefined();
    expect(authApi.endpoints.refreshToken).toBeDefined();
    expect(authApi.endpoints.logout).toBeDefined();
    expect(authApi.endpoints.getCurrentUser).toBeDefined();
  });
});
