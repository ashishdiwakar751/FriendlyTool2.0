import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../../test/utils.js';
import { AdminDashboardPage } from './AdminDashboardPage.js';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual as any,
    useNavigate: () => vi.fn(),
  };
});

describe('AdminDashboardPage Component', () => {
  it('renders admin dashboard view correctly', () => {
    const { container } = render(<AdminDashboardPage />);
    expect(container).toBeDefined();
  });
});
