import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { Navbar } from './Navbar.js';

vi.mock('../auth/auth.hooks.js', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false }),
}));

describe('Navbar Component', () => {
  it('renders navbar brand logo and navigation links', () => {
    const { getByText } = render(<Navbar />);
    expect(getByText('Features')).toBeInTheDocument();
  });
});
