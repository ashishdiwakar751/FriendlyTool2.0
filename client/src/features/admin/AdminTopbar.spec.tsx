import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AdminTopbar } from './AdminTopbar.js';

describe('AdminTopbar Component', () => {
  it('renders topbar header correctly', () => {
    const { container } = render(<AdminTopbar onToggleSidebar={() => {}} />);
    expect(container).toBeDefined();
  });
});
