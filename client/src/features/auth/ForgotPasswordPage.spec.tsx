import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { ForgotPasswordPage } from './ForgotPasswordPage.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ forgotPassword: vi.fn(), isLoading: false }),
}));

describe('ForgotPasswordPage Component', () => {
  it('renders password reset request form correctly', () => {
    const { container } = render(<ForgotPasswordPage />);
    expect(container).toBeDefined();
  });
});
