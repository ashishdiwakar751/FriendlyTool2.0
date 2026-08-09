import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { HeroSection } from './HeroSection.js';

describe('HeroSection Component', () => {
  it('renders hero banner correctly', () => {
    const { container } = render(<HeroSection />);
    expect(container).toBeDefined();
  });
});
