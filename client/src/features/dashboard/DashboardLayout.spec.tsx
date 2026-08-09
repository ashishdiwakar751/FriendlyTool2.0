import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { DashboardLayout } from './DashboardLayout.js';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual as any,
    useNavigate: () => vi.fn(),
  };
});

vi.mock('../auth/auth.hooks.js', () => ({
  useAuth: () => ({ user: { name: 'Test User', email: 'test@example.com' }, isAuthenticated: true, logout: vi.fn() }),
}));

describe('DashboardLayout Component', () => {
  it('renders children and layout successfully', () => {
    const { getByText } = render(
      <DashboardLayout activeNavItem="overview">
        <div>Test Content</div>
      </DashboardLayout>
    );
    expect(getByText('Test Content')).toBeInTheDocument();
  });
});
