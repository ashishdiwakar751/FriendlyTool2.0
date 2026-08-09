import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { DashboardWidgets } from './DashboardWidgets.js';

describe('DashboardWidgets Component', () => {
  it('renders admin widgets correctly', () => {
    const { container } = render(<DashboardWidgets />);
    expect(container).toBeDefined();
  });
});
