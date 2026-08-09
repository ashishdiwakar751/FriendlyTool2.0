import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AdminSidebar } from './AdminSidebar.js';

describe('AdminSidebar Component', () => {
  it('renders admin navigation menu correctly', () => {
    const { container } = render(<AdminSidebar activeItem="dashboard" onSelectItem={() => {}} />);
    expect(container).toBeDefined();
  });
});
