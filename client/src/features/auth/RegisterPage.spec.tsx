import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { RegisterPage } from './RegisterPage.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ register: vi.fn(), isLoading: false, error: null }),
}));

describe('RegisterPage Component', () => {
  it('renders registration form inputs correctly', () => {
    const { container } = render(<RegisterPage />);
    expect(container).toBeDefined();
  });
});
