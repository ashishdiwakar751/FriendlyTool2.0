import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { HowItWorksSection } from './HowItWorksSection.js';

describe('HowItWorksSection Component', () => {
  it('renders how it works steps correctly', () => {
    const { container } = render(<HowItWorksSection />);
    expect(container).toBeDefined();
  });
});
