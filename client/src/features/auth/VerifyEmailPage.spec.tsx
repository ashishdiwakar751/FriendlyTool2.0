import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { VerifyEmailPage } from './VerifyEmailPage.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ verifyEmail: vi.fn(), isLoading: false }),
}));

describe('VerifyEmailPage Component', () => {
  it('renders email verification view correctly', () => {
    const { container } = render(<VerifyEmailPage />);
    expect(container).toBeDefined();
  });
});
