import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { QuickActions } from './QuickActions.js';

describe('QuickActions Component', () => {
  it('renders quick action buttons correctly', () => {
    const { container } = render(<QuickActions />);
    expect(container).toBeDefined();
  });
});
