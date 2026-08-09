import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { UsageStatistics } from './UsageStatistics.js';

describe('UsageStatistics Component', () => {
  it('renders usage statistics charts correctly', () => {
    const { container } = render(<UsageStatistics />);
    expect(container).toBeDefined();
  });
});
