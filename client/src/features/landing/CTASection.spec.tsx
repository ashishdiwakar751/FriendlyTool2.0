import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { CTASection } from './CTASection.js';

describe('CTASection Component', () => {
  it('renders call to action banner correctly', () => {
    const { container } = render(<CTASection />);
    expect(container).toBeDefined();
  });
});
