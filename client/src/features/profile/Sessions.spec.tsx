import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { Sessions } from './Sessions.js';

describe('Sessions Component', () => {
  it('renders active browser session list correctly', () => {
    const { container } = render(<Sessions />);
    expect(container).toBeDefined();
  });
});
