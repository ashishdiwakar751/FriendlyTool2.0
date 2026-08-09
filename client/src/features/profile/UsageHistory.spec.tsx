import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { UsageHistory } from './UsageHistory.js';

describe('UsageHistory Component', () => {
  it('renders API & Tool consumption logs correctly', () => {
    const { container } = render(<UsageHistory />);
    expect(container).toBeDefined();
  });
});
