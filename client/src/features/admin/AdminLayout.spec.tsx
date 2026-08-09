import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AdminLayout } from './AdminLayout.js';

describe('AdminLayout Component', () => {
  it('renders admin layout container correctly', () => {
    const { getByText } = render(<AdminLayout><div>Admin Panel</div></AdminLayout>);
    expect(getByText('Admin Panel')).toBeInTheDocument();
  });
});
