import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { GoogleCallbackPage } from './GoogleCallbackPage.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ handleGoogleCallback: vi.fn(), isLoading: false }),
}));

describe('GoogleCallbackPage Component', () => {
  it('renders OAuth callback spinner view correctly', () => {
    const { container } = render(<GoogleCallbackPage />);
    expect(container).toBeDefined();
  });
});
