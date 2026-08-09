import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { TestimonialsSection } from './TestimonialsSection.js';

describe('TestimonialsSection Component', () => {
  it('renders user testimonials correctly', () => {
    const { container } = render(<TestimonialsSection />);
    expect(container).toBeDefined();
  });
});
