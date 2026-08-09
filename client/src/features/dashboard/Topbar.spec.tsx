import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { Topbar } from './Topbar.js';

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

describe('Topbar Component', () => {
  it('renders topbar layout correctly', () => {
    const handleToggle = vi.fn();
    const { container } = render(<Topbar onToggleSidebar={handleToggle} />);
    expect(container).toBeDefined();
  });
});
