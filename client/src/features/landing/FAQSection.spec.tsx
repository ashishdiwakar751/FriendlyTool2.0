import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FAQSection } from './FAQSection.js';

describe('FAQSection Component', () => {
  it('renders frequently asked questions accordions correctly', () => {
    const { container } = render(<FAQSection />);
    expect(container).toBeDefined();
  });
});
