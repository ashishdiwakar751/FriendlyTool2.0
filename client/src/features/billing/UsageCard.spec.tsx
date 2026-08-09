import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { UsageCard } from './UsageCard.js';

describe('UsageCard Component', () => {
  it('renders monthly usage limit card correctly', () => {
    const { container } = render(<UsageCard />);
    expect(container).toBeDefined();
  });
});
