import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { DashboardPage } from './DashboardPage.js';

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

describe('DashboardPage Component', () => {
  it('renders dashboard overview correctly', () => {
    const { container } = render(<DashboardPage />);
    expect(container).toBeDefined();
  });
});
