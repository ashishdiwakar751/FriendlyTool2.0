import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { LandingPage } from './LandingPage.js';

describe('LandingPage Component', () => {
  it('renders landing page main layout correctly', () => {
    const { container } = render(<LandingPage />);
    expect(container).toBeDefined();
  });
});
