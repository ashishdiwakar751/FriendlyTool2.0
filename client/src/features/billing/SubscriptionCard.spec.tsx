import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { SubscriptionCard } from './SubscriptionCard.js';

describe('SubscriptionCard Component', () => {
  it('renders subscription summary card correctly', () => {
    const { container } = render(<SubscriptionCard />);
    expect(container).toBeDefined();
  });
});
