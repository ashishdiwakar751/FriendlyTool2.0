import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { BillingOverview } from './BillingOverview.js';

describe('BillingOverview Component (Profile)', () => {
  it('renders profile billing overview section correctly', () => {
    const { container } = render(<BillingOverview />);
    expect(container).toBeDefined();
  });
});
