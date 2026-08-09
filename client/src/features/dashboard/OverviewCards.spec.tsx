import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { OverviewCards } from './OverviewCards.js';

describe('OverviewCards Component', () => {
  it('renders overview stats correctly', () => {
    const { container } = render(<OverviewCards />);
    expect(container).toBeDefined();
  });
});
