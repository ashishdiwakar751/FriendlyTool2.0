import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { ProtectedRoute } from './ProtectedRoute.js';

vi.mock('./auth.hooks.js', () => ({
  useAuth: () => ({ isAuthenticated: true, user: { role: 'user' } }),
}));

describe('ProtectedRoute Component', () => {
  it('renders child components when authenticated', () => {
    const { getByText } = render(
      <ProtectedRoute>
        <div>Protected Area</div>
      </ProtectedRoute>
    );
    expect(getByText('Protected Area')).toBeInTheDocument();
  });
});
