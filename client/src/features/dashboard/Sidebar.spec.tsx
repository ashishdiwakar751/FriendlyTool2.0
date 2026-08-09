import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { Sidebar } from './Sidebar.js';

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

describe('Sidebar Component', () => {
  it('renders navigation items correctly', () => {
    const handleClose = vi.fn();
    const handleSelect = vi.fn();
    const { getByText } = render(
      <Sidebar isOpen={true} onClose={handleClose} activeNavItem="overview" onSelectNavItem={handleSelect} />
    );
    expect(getByText('Overview')).toBeInTheDocument();
    expect(getByText('PDF Tools')).toBeInTheDocument();
  });
});
