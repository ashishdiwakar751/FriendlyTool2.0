import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ImageHomePage } from './ImageHomePage.js';

describe('ImageHomePage Component', () => {
  it('renders image tool home page correctly', () => {
    const { container } = render(<ImageHomePage />);
    expect(container).toBeDefined();
  });
});
