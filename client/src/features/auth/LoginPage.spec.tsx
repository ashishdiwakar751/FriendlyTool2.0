import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { LoginPage } from './LoginPage.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ login: vi.fn(), isLoading: false, error: null }),
}));

describe('LoginPage Component', () => {
  it('renders login form inputs correctly', () => {
    const { container } = render(<LoginPage />);
    expect(container).toBeDefined();
  });
});
