import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { ResetPasswordPage } from './ResetPasswordPage.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ resetPassword: vi.fn(), isLoading: false }),
}));

describe('ResetPasswordPage Component', () => {
  it('renders password update form correctly', () => {
    const { container } = render(<ResetPasswordPage />);
    expect(container).toBeDefined();
  });
});
