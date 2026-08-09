import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PricingSection } from './PricingSection.js';

describe('PricingSection Component', () => {
  it('renders landing pricing plans correctly', () => {
    const { container } = render(<PricingSection />);
    expect(container).toBeDefined();
  });
});
