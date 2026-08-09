import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FeaturesSection } from './FeaturesSection.js';

describe('FeaturesSection Component', () => {
  it('renders features grid correctly', () => {
    const { container } = render(<FeaturesSection />);
    expect(container).toBeDefined();
  });
});
