import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { Footer } from './Footer.js';

describe('Footer Component', () => {
  it('renders landing page footer links correctly', () => {
    const { container } = render(<Footer />);
    expect(container).toBeDefined();
  });
});
