import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ChartCard } from './ChartCard.js';

describe('ChartCard Component', () => {
  it('renders analytics chart wrapper correctly', () => {
    const { container } = render(<ChartCard title="Analytics"><div>Chart</div></ChartCard>);
    expect(container).toBeDefined();
  });
});
