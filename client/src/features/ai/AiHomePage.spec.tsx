import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AiHomePage } from './AiHomePage.js';

describe('AiHomePage Component', () => {
  it('renders AI main page view correctly', () => {
    const { container } = render(<AiHomePage />);
    expect(container).toBeDefined();
  });
});
